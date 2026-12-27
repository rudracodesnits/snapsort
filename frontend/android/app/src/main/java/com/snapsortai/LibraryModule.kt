package com.snapsortai

import android.app.Activity
import android.content.*
import android.graphics.*
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import java.security.MessageDigest
import java.util.concurrent.Executors

class LibraryPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext) = listOf(LibraryModule(context))
    override fun createViewManagers(context: ReactApplicationContext) = emptyList<ViewManager<*, *>>()
}

class LibraryModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName() = "LocalLibrary"
    private val worker = Executors.newSingleThreadExecutor()
    private val resolver = context.contentResolver
    private val images = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    private var pending: Promise? = null

    init {
        context.addActivityEventListener(object: BaseActivityEventListener() {
            override fun onActivityResult(activity: Activity, code: Int, result: Int, data: Intent?) {
                if (code == 4172) {
                    val callback = pending
                    pending = null
                    callback?.resolve(result == Activity.RESULT_OK)
                }
            }
        })
    }

    private fun task(p: Promise, block: () -> Any) {
        worker.execute {
            try { p.resolve(block()) }
            catch (_: Exception) { p.reject("MEDIA", "Media unavailable. Check photo access and retry.") }
        }
    }

    // Keyset pagination remains stable when photos are added during a scan.
    @ReactMethod fun page(after: String, since: Double, limit: Int, p: Promise) = task(p) {
        val columns = arrayOf("_id","_display_name","width","height","_size","date_added","date_modified","bucket_display_name","mime_type")
        val result = Arguments.createArray()
        resolver.query(images,columns,"_id > ? AND (date_modified >= ? OR date_added >= ?)",
            arrayOf(after,since.toLong().toString(),since.toLong().toString()),"_id ASC")!!.use { cursor ->
            while (result.size() < limit && cursor.moveToNext()) {
                val id = cursor.getLong(0)
                result.pushMap(Arguments.createMap().apply {
                    putString("cursor",id.toString())
                    putString("uri",ContentUris.withAppendedId(images,id).toString())
                    putString("filename",cursor.getString(1) ?: "")
                    putInt("width",cursor.getInt(2))
                    putInt("height",cursor.getInt(3))
                    putDouble("sizeBytes",cursor.getDouble(4))
                    putDouble("createdAt",cursor.getDouble(5)*1000)
                    putDouble("modifiedAt",cursor.getDouble(6)*1000)
                    putString("folder",cursor.getString(7) ?: "")
                    putString("mime",cursor.getString(8) ?: "")
                })
            }
        }
        result
    }

    @ReactMethod fun visible(p: Promise) = task(p) {
        val ids = Arguments.createArray()
        resolver.query(images,arrayOf("_id"),null,null,null)!!.use { c ->
            while(c.moveToNext()) ids.pushString(c.getString(0))
        }
        ids
    }

    @ReactMethod fun trash(values: ReadableArray, p: Promise) {
        UiThreadUtil.runOnUiThread {
            if (Build.VERSION.SDK_INT < 30 || pending != null || currentActivity == null) {
                p.reject("UNAVAILABLE","Use Gallery to remove these images.")
                return@runOnUiThread
            }
            try {
                val uris = (0 until values.size()).map {
                    val uri = Uri.parse(values.getString(it)!!)
                    require(ContentUris.withAppendedId(images, ContentUris.parseId(uri)) == uri)
                    uri
                }
                val request = MediaStore.createTrashRequest(resolver,uris,true)
                pending = p
                currentActivity!!.startIntentSenderForResult(request.intentSender,4172,null,0,0,0)
            } catch (_: Exception) {
                pending = null
                p.reject("TRASH","Unable to open Android trash approval.")
            }
        }
    }

    @ReactMethod fun fingerprint(value: String,p: Promise) = task(p) {
        val uri = Uri.parse(value)
        val digest = MessageDigest.getInstance("SHA-256")
        resolver.openInputStream(uri)!!.use { stream ->
            val buffer = ByteArray(65536)
            while(true) {
                val count = stream.read(buffer)
                if(count < 0) break
                digest.update(buffer,0,count)
            }
        }
        val opts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it,null,opts) }
        require(opts.outWidth>0 && opts.outHeight>0)
        while(maxOf(opts.outWidth,opts.outHeight)/opts.inSampleSize.coerceAtLeast(1)>512)
            opts.inSampleSize = opts.inSampleSize.coerceAtLeast(1)*2
        opts.inJustDecodeBounds = false
        val bitmap = resolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it,null,opts)!! }
        val small = Bitmap.createScaledBitmap(bitmap,17,16,true)
        val pixels = IntArray(272)
        small.getPixels(pixels,0,17,0,0,17,16)
        small.recycle()
        if(bitmap !== small) bitmap.recycle()
        val gray = pixels.map { (299*Color.red(it)+587*Color.green(it)+114*Color.blue(it))/1000 }
        val mean = gray.average()
        fun bits(test:(Int)->Boolean) = (0..255).chunked(4).joinToString("") { group ->
            group.fold(0) { acc,i -> acc*2 + if(test(i+i/16)) 1 else 0 }.toString(16)
        }
        Arguments.createMap().apply {
            putString("exact",digest.digest().joinToString("") { "%02x".format(it) })
            putString("avg",bits { gray[it] > mean })
            putString("diff",bits { gray[it] > gray[it+1] })
        }
    }
}
