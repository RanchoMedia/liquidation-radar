// Browser-only, imported first by WalletConnect.tsx: the Solana libraries expect Node's global Buffer.
import { Buffer } from "buffer";

const scope = globalThis as { Buffer?: typeof Buffer };
scope.Buffer ??= Buffer;
