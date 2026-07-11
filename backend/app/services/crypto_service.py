from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives import hashes, serialization


class CryptoService:

    @staticmethod
    def generate_key_pair():

        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
        )

        public_key = private_key.public_key()

        private_pem = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        ).decode()

        public_pem = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        ).decode()

        return {
            "private_key": private_pem,
            "public_key": public_pem,
        }

    @staticmethod
    def encrypt(
        message: str,
        public_key_pem: str,
    ):

        public_key = serialization.load_pem_public_key(
            public_key_pem.encode()
        )

        encrypted = public_key.encrypt(
            message.encode(),
            padding.OAEP(
                mgf=padding.MGF1(
                    algorithm=hashes.SHA256()
                ),
                algorithm=hashes.SHA256(),
                label=None,
            ),
        )

        return encrypted.hex()

    @staticmethod
    def decrypt(
        encrypted_hex: str,
        private_key_pem: str,
    ):

        private_key = serialization.load_pem_private_key(
            private_key_pem.encode(),
            password=None,
        )

        decrypted = private_key.decrypt(
            bytes.fromhex(encrypted_hex),
            padding.OAEP(
                mgf=padding.MGF1(
                    algorithm=hashes.SHA256()
                ),
                algorithm=hashes.SHA256(),
                label=None,
            ),
        )

        return decrypted.decode()