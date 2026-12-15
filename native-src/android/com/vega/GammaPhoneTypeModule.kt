package com.vega

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import fi.iki.elonen.NanoHTTPD
import java.net.Inet4Address
import java.net.NetworkInterface

/**
 * GammaTV: lets a phone type into the TV search box over the home Wi-Fi.
 * While the TV search panel is open, a small web page is served on the local
 * network. The phone opens it from a QR code; every request must carry the
 * random code shown on the TV, and the server stops when the panel closes.
 */
class GammaPhoneTypeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var server: PhoneTypeServer? = null

    override fun getName(): String = "GammaPhoneType"

    private fun emit(type: String, text: String) {
        val ctx = reactApplicationContext
        if (!ctx.hasActiveReactInstance()) return
        val map = Arguments.createMap()
        map.putString("type", type)
        map.putString("text", text)
        ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit("GammaPhoneType", map)
    }

    @ReactMethod
    fun start(code: String, promise: Promise) {
        try {
            server?.stop()
            server = null
            val host = lanAddress()
            if (host == null) {
                promise.reject("NO_NETWORK", "The TV is not on a local network")
                return
            }
            var started: PhoneTypeServer? = null
            for (port in listOf(8765, 8766, 8767, 0)) {
                val candidate = PhoneTypeServer(port, code)
                try {
                    candidate.start(NanoHTTPD.SOCKET_READ_TIMEOUT, true)
                    started = candidate
                    break
                } catch (_: Exception) {
                    // Port busy, try the next one.
                }
            }
            if (started == null) {
                promise.reject("START_FAILED", "Could not open a port for phone typing")
                return
            }
            server = started
            val result = Arguments.createMap()
            result.putString("url", "http://$host:${started.listeningPort}/?k=$code")
            result.putString("host", "$host:${started.listeningPort}")
            result.putString("shortUrl", "$host:${started.listeningPort}/$code")
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("START_FAILED", e.message, e)
        }
    }

    @ReactMethod
    fun stop() {
        try {
            server?.stop()
        } catch (_: Exception) {
        }
        server = null
    }

    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}

    override fun invalidate() {
        stop()
        super.invalidate()
    }

    private fun lanAddress(): String? {
        var fallback: String? = null
        try {
            val interfaces = NetworkInterface.getNetworkInterfaces() ?: return null
            for (iface in interfaces.toList()) {
                if (!iface.isUp || iface.isLoopback) continue
                for (addr in iface.inetAddresses.toList()) {
                    if (addr !is Inet4Address || addr.isLoopbackAddress || !addr.isSiteLocalAddress) continue
                    val ip = addr.hostAddress ?: continue
                    val name = iface.name.lowercase()
                    if (name.startsWith("wlan") || name.startsWith("eth")) return ip
                    if (fallback == null) fallback = ip
                }
            }
        } catch (_: Exception) {
        }
        return fallback
    }

    private inner class PhoneTypeServer(port: Int, private val code: String) : NanoHTTPD(port) {
        private var greeted = false

        override fun serve(session: IHTTPSession): Response {
            @Suppress("DEPRECATION")
            val params = session.parms ?: emptyMap()
            val pathCode = (session.uri ?: "").trim('/')
            if (params["k"] != code && pathCode != code) {
                return newFixedLengthResponse(Response.Status.FORBIDDEN, "text/plain", "This code has expired. Scan the code on the TV again.")
            }
            val text = (params["q"] ?: "").take(200)
            return when (session.uri) {
                "/t" -> {
                    emit("text", text)
                    ok()
                }
                "/s" -> {
                    emit("submit", text)
                    ok()
                }
                else -> {
                    if (!greeted) {
                        greeted = true
                        emit("connect", "")
                    }
                    val page = newFixedLengthResponse(Response.Status.OK, "text/html; charset=utf-8", PAGE.replace("__CODE__", code))
                    page.addHeader("Cache-Control", "no-store")
                    page
                }
            }
        }

        private fun ok(): Response {
            val response = newFixedLengthResponse(Response.Status.OK, "text/plain", "ok")
            response.addHeader("Cache-Control", "no-store")
            return response
        }
    }

    companion object {
        private val PAGE = """
<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Type on your TV</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#0A1022;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;padding:28px 20px}
h1{font-size:22px;margin:0 0 6px}p{margin:0 0 22px;color:rgba(255,255,255,.65);font-size:14px;line-height:1.5}
.b{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:rgba(61,139,255,.14);border:1px solid rgba(61,139,255,.35);margin-bottom:18px;font-size:14px}
.d{width:8px;height:8px;border-radius:50%;background:#3CCB7F}
input{width:100%;font-size:20px;padding:15px 16px;border-radius:14px;border:1px solid #3D8BFF;background:rgba(255,255,255,.08);color:#fff;outline:none}
button{margin-top:14px;width:100%;font-size:17px;font-weight:600;padding:15px;border:0;border-radius:14px;background:#3D8BFF;color:#fff}
.s{margin-top:12px;font-size:13px;color:rgba(255,255,255,.5);min-height:18px}
</style></head><body>
<h1>Gamma<span style="color:#3D8BFF">TV</span> search</h1>
<p>Type here and the letters show up on your TV.</p>
<div class="b"><span class="d"></span>Connected to your TV</div>
<form id="f"><input id="q" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Search movies and shows" autofocus>
<button type="submit">Search on TV</button></form>
<div class="s" id="s"></div>
<script>
var k="__CODE__",q=document.getElementById('q'),s=document.getElementById('s'),t=null;
function send(p,v){return fetch(p+'?k='+k+'&q='+encodeURIComponent(v),{cache:'no-store'}).then(function(r){s.textContent=r.ok?'':'The TV closed the connection. Scan the code again.';}).catch(function(){s.textContent='Cannot reach the TV. Check that both are on the same Wi-Fi.';});}
q.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){send('/t',q.value);},120);});
document.getElementById('f').addEventListener('submit',function(e){e.preventDefault();clearTimeout(t);send('/s',q.value).then(function(){s.textContent='Sent to the TV.';});});
</script></body></html>
""".trimIndent()
    }
}
