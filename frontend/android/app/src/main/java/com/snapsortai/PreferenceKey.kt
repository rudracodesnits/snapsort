package com.snapsortai

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.annotation.RequiresApi
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Store only a wrapped per-install MMKV key in private preferences. */
@RequiresApi(23)
object PreferenceKey {
    private const val alias = "SnapSortPreferences"

    @Synchronized fun load(context: Context): String {
        val prefs = context.getSharedPreferences(alias, Context.MODE_PRIVATE)
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val wrapped = prefs.getString("wrapped", null)
        val existing = store.getKey(alias, null) as? SecretKey
        if (wrapped != null) {
            val bytes = Base64.decode(wrapped, Base64.NO_WRAP)
            cipher.init(Cipher.DECRYPT_MODE, requireNotNull(existing), GCMParameterSpec(128, bytes, 0, 12))
            return String(cipher.doFinal(bytes, 12, bytes.size - 12), Charsets.US_ASCII)
        }
        val key = existing ?: KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build())
            generateKey()
        }
        cipher.init(Cipher.ENCRYPT_MODE, key)
        check(cipher.iv.size == 12)
        val secret = Base64.encodeToString(ByteArray(12).also { SecureRandom().nextBytes(it) }, Base64.NO_WRAP)
        val data = cipher.iv + cipher.doFinal(secret.toByteArray(Charsets.US_ASCII))
        check(prefs.edit().putString("wrapped", Base64.encodeToString(data, Base64.NO_WRAP)).commit())
        return secret
    }
}
