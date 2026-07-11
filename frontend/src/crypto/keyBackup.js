import {
    arrayBufferToBase64,
    base64ToArrayBuffer,
    getMyPrivateKey,
    importPublicKey,
} from "./rsa";
import { savePrivateKey, savePublicKey } from "./keyStore";

const KDF_ITERATIONS = 600000;

async function deriveKey(password, salt) {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveKey"],
    );

    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            hash: "SHA-256",
            salt,
            iterations: KDF_ITERATIONS,
        },
        material,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
    );
}

export async function createKeyBackup(userId, password, publicKey) {
    const privateKey = await getMyPrivateKey(userId);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encryptionKey = await deriveKey(password, salt);
    const privateKeyBytes = await crypto.subtle.exportKey("pkcs8", privateKey);
    const encryptedPrivateKey = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        encryptionKey,
        privateKeyBytes,
    );

    return {
        public_key: publicKey,
        encrypted_private_key: arrayBufferToBase64(encryptedPrivateKey),
        salt: arrayBufferToBase64(salt),
        iv: arrayBufferToBase64(iv),
        kdf_algorithm: "PBKDF2-SHA256",
        kdf_iterations: KDF_ITERATIONS,
    };
}

export async function restoreKeyBackup(userId, password, backup) {
    if (
        backup.kdf_algorithm !== "PBKDF2-SHA256" ||
        backup.kdf_iterations !== KDF_ITERATIONS
    ) {
        throw new Error("This encryption key uses an unsupported format.");
    }

    const encryptionKey = await deriveKey(
        password,
        new Uint8Array(base64ToArrayBuffer(backup.salt)),
    );
    const privateKeyBytes = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: new Uint8Array(base64ToArrayBuffer(backup.iv)),
        },
        encryptionKey,
        base64ToArrayBuffer(backup.encrypted_private_key),
    );
    const privateKey = await crypto.subtle.importKey(
        "pkcs8",
        privateKeyBytes,
        { name: "RSA-OAEP", hash: "SHA-256" },
        true,
        ["decrypt"],
    );
    const publicKey = await importPublicKey(backup.public_key);

    await savePrivateKey(userId, privateKey);
    await savePublicKey(userId, publicKey);
}
