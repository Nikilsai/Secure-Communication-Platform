import {
    savePrivateKey,
    getPrivateKey,
    savePublicKey,
    getPublicKey,
} from "./keyStore";

export async function generateRSAKeys(userId) {

    const keyPair = await crypto.subtle.generateKey(
        {
            name: "RSA-OAEP",
            modulusLength: 3072,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256",
        },
        true,
        ["encrypt", "decrypt"],
    );

    await savePrivateKey(
        userId,
        keyPair.privateKey,
    );

    await savePublicKey(
        userId,
        keyPair.publicKey,
    );

    const exported = await crypto.subtle.exportKey(
        "spki",
        keyPair.publicKey,
    );

    return arrayBufferToBase64(
        exported,
    );

}

export async function getMyPrivateKey(userId) {

    return await getPrivateKey(userId);

}

export async function getMyPublicKey(userId) {

    return await getPublicKey(userId);

}

export async function importPublicKey(key) {

    // Remove PEM headers if present
    const base64 = key
        .replace("-----BEGIN PUBLIC KEY-----", "")
        .replace("-----END PUBLIC KEY-----", "")
        .replace(/\s/g, "");

    return await crypto.subtle.importKey(
        "spki",
        base64ToArrayBuffer(base64),
        {
            name: "RSA-OAEP",
            hash: "SHA-256",
        },
        true,
        ["encrypt"],
    );

}

export function arrayBufferToBase64(buffer) {

    let binary = "";

    const bytes = new Uint8Array(buffer);

    for (let i = 0; i < bytes.length; i++) {

        binary += String.fromCharCode(
            bytes[i]
        );

    }

    return btoa(binary);

}

export function base64ToArrayBuffer(base64) {

    const binary = atob(base64);

    const bytes = new Uint8Array(
        binary.length,
    );

    for (let i = 0; i < binary.length; i++) {

        bytes[i] = binary.charCodeAt(i);

    }

    return bytes.buffer;

}
