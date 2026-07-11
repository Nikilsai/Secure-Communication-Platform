import {
    generateAESKey,
    encryptAES,
    decryptAES,
} from "./aes";

import {
    importPublicKey,
    getMyPrivateKey,
    getMyPublicKey,
    arrayBufferToBase64,
    base64ToArrayBuffer,
} from "./rsa";

async function exportAESKey(key) {

    return await crypto.subtle.exportKey(
        "raw",
        key,
    );

}

async function importAESKey(rawKey) {

    return await crypto.subtle.importKey(
        "raw",
        rawKey,
        {
            name: "AES-GCM",
        },
        true,
        [
            "encrypt",
            "decrypt",
        ],
    );

}

export async function encryptHybrid(
    message,
    receiverPublicKeyBase64,
){

    const aesKey =
        await generateAESKey();

    const {
        ciphertext,
        iv,
    } = await encryptAES(
        message,
        aesKey,
    );

    const rawAES =
        await exportAESKey(
            aesKey,
        );

    const senderPublicKey = await getMyPublicKey(
        localStorage.getItem("userId"),
    );

    const receiverPublicKey =
        await importPublicKey(
            receiverPublicKeyBase64,
        );

    const senderEncryptedKey =
        await crypto.subtle.encrypt(
            {
                name:"RSA-OAEP",
            },
            senderPublicKey,
            rawAES,
        );
    const receiverEncryptedKey =
        await crypto.subtle.encrypt(
            {
                name:"RSA-OAEP",
            },
            receiverPublicKey,
            rawAES,
        );

    return {

        encrypted_message:
            arrayBufferToBase64(
                ciphertext,
            ),

        sender_encrypted_key:
            arrayBufferToBase64(
                senderEncryptedKey,
            ),

        receiver_encrypted_key:
            arrayBufferToBase64(
                receiverEncryptedKey,
            ),

        iv:
            arrayBufferToBase64(
                iv.buffer,
            ),

    };

}

export async function decryptHybrid(
    msg,
    myId,
){

    const isSender =
        String(msg.sender_id) === String(myId);

    const encryptedKey =
        isSender
            ? msg.sender_encrypted_key
            : msg.receiver_encrypted_key;

    const privateKey =
        await getMyPrivateKey(myId);

    if (!privateKey) {
        throw new Error("No encryption key is available for this account.");
    }

    const rawAES =
        await crypto.subtle.decrypt(
            {
                name: "RSA-OAEP",
            },
            privateKey,
            base64ToArrayBuffer(
                encryptedKey,
            ),
        );

    const aesKey =
        await importAESKey(
            rawAES,
        );

    return await decryptAES(

        new Uint8Array(
            base64ToArrayBuffer(
                msg.encrypted_message,
            ),
        ),

        new Uint8Array(
            base64ToArrayBuffer(
                msg.iv,
            ),
        ),

        aesKey,

    );

}
