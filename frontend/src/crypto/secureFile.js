import { generateAESKey } from "./aes";
import {
    arrayBufferToBase64,
    base64ToArrayBuffer,
    getMyPrivateKey,
    getMyPublicKey,
    importPublicKey,
} from "./rsa";

async function importAESKey(rawKey) {
    return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, ["decrypt"]);
}

async function encryptedKeyFor(key, publicKey) {
    const rawKey = await crypto.subtle.exportKey("raw", key);
    return arrayBufferToBase64(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, publicKey, rawKey));
}

export async function encryptFile(file, receiverPublicKeyBase64) {
    const key = await generateAESKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await file.arrayBuffer());
    const senderPublicKey = await getMyPublicKey(localStorage.getItem("userId"));
    if (!senderPublicKey) throw new Error("Your secure messaging key is unavailable.");
    return {
        encryptedFile: new Blob([encrypted], { type: "application/octet-stream" }),
        sender_encrypted_key: await encryptedKeyFor(key, senderPublicKey),
        receiver_encrypted_key: await encryptedKeyFor(key, await importPublicKey(receiverPublicKeyBase64)),
        iv: arrayBufferToBase64(iv),
    };
}

export async function decryptFile(fileMetadata, encryptedData, myId) {
    const encryptedKey = String(fileMetadata.sender_id) === String(myId)
        ? fileMetadata.sender_encrypted_key
        : fileMetadata.receiver_encrypted_key;
    const privateKey = await getMyPrivateKey(myId);
    if (!privateKey) throw new Error("No encryption key is available for this account.");
    const rawKey = await crypto.subtle.decrypt(
        { name: "RSA-OAEP" }, privateKey, base64ToArrayBuffer(encryptedKey),
    );
    const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(base64ToArrayBuffer(fileMetadata.iv)) },
        await importAESKey(rawKey), encryptedData,
    );
    return new Blob([decrypted], { type: fileMetadata.mime_type });
}
