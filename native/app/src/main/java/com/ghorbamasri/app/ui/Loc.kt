package com.ghorbamasri.app.ui

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.core.content.ContextCompat
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Location with an honest state machine, so the screen can tell the user what to do instead of one generic error.
 * Order: permission -> system switch -> Fused (Play Services) -> LocationManager fallback -> last known fix.
 */
/** UI state for the location button, hoisted so the note can live next to the map controls. */
object LocUi {
    var state by androidx.compose.runtime.mutableStateOf(Loc.IDLE)
}

object Loc {
    const val FINE = Manifest.permission.ACCESS_FINE_LOCATION
    const val COARSE = Manifest.permission.ACCESS_COARSE_LOCATION

    /** idle, working, ok, noperm, blocked, disabled, nofix */
    const val IDLE = "idle"
    const val WORKING = "working"
    const val OK = "ok"
    const val NO_PERM = "noperm"
    const val BLOCKED = "blocked"
    const val DISABLED = "disabled"
    const val NO_FIX = "nofix"

    fun hasPermission(ctx: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(ctx, FINE) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(ctx, COARSE) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    /** True when the phone's own location switch is on (GPS or network provider enabled). */
    fun systemEnabled(ctx: Context): Boolean {
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return false
        return try {
            lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
        } catch (e: Exception) { false }
    }

    fun openLocationSettings(ctx: Context) {
        try { ctx.startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
    }

    fun openAppSettings(ctx: Context) {
        try {
            ctx.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: Exception) {}
    }

    fun lastKnown(ctx: Context): Location? {
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
        var best: Location? = null
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER)) {
            try {
                val l = lm.getLastKnownLocation(p) ?: continue
                if (best == null || l.time > best!!.time) best = l
            } catch (e: Exception) {}
        }
        return best
    }

    private fun gmsReady(ctx: Context): Boolean = try {
        com.google.android.gms.common.GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(ctx) ==
            com.google.android.gms.common.ConnectionResult.SUCCESS
    } catch (e: Throwable) { false }

    /**
     * Asks for one fresh fix. Reports every step through [onState] so the UI can show progress and a real instruction.
     */
    fun locate(ctx: Context, onState: (String) -> Unit, onFix: (Location) -> Unit) {
        if (!hasPermission(ctx)) { onState(NO_PERM); return }
        if (!systemEnabled(ctx)) { onState(DISABLED); return }

        onState(WORKING)
        val main = Handler(Looper.getMainLooper())
        val done = AtomicBoolean(false)
        val startedAt = System.currentTimeMillis()

        fun finish(loc: Location?) {
            if (!done.compareAndSet(false, true)) return
            if (loc != null) { onFix(loc); onState(OK) } else {
                // last resort: an old fix beats nothing, but say it may be old
                val old = try { lastKnown(ctx) } catch (e: Exception) { null }
                if (old != null) { onFix(old); onState(OK) } else onState(NO_FIX)
            }
        }

        // 1) Fused provider: uses Wi-Fi/cell, so it gets a fix indoors where raw GPS never will.
        var askedFused = false
        if (gmsReady(ctx)) {
            try {
                val client = com.google.android.gms.location.LocationServices.getFusedLocationProviderClient(ctx)
                val cts = com.google.android.gms.tasks.CancellationTokenSource()
                askedFused = true
                try {
                    client.getCurrentLocation(com.google.android.gms.location.Priority.PRIORITY_HIGH_ACCURACY, cts.token)
                        .addOnSuccessListener { l -> if (l != null) finish(l) }
                } catch (e: Throwable) {}
                try {
                    client.lastLocation.addOnSuccessListener { l ->
                        // accept a recent cached fix straight away, otherwise wait for the fresh one
                        if (l != null && System.currentTimeMillis() - l.time < 120000L) finish(l)
                    }
                } catch (e: Throwable) {}
                main.postDelayed({ try { cts.cancel() } catch (e: Exception) {} }, 18000L)
            } catch (e: Throwable) { askedFused = false }
        }

        // 2) LocationManager updates in parallel, for phones without Play Services or when Fused is slow.
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
        val listener = object : android.location.LocationListener {
            override fun onLocationChanged(loc: Location) { try { lm?.removeUpdates(this) } catch (e: Exception) {}; finish(loc) }
            override fun onProviderEnabled(provider: String) {}
            override fun onProviderDisabled(provider: String) {}
            override fun onStatusChanged(provider: String?, status: Int, extras: android.os.Bundle?) {}
        }
        val providers = try {
            listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER).filter { lm?.isProviderEnabled(it) == true }
        } catch (e: Exception) { emptyList() }
        main.post {
            providers.forEach { p -> try { lm?.requestLocationUpdates(p, 1000L, 0f, listener, Looper.getMainLooper()) } catch (e: Exception) {} }
        }

        // 3) Hard stop after 25s so the button never stays stuck.
        main.postDelayed({
            if (!done.get()) {
                try { lm?.removeUpdates(listener) } catch (e: Exception) {}
                val fresh = lastKnown(ctx)?.takeIf { System.currentTimeMillis() - it.time < 120000L }
                if (fresh != null) finish(fresh)
                else if (askedFused) finish(null) else finish(null)
            }
        }, 25000L)
        if (startedAt == 0L) finish(null)
    }
}
