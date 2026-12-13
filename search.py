"""Local multilingual passage ranking. Only the Next.js backend calls this service."""
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

folder = Path(os.environ.get("MODEL_DIR", "model"))
tokenizer = Tokenizer.from_file(str(folder / "tokenizer.json"))
tokenizer.enable_truncation(max_length=128)
tokenizer.enable_padding(pad_id=1, pad_token="<pad>")
options = ort.SessionOptions()
options.intra_op_num_threads = 2
model = ort.InferenceSession(str(folder / "model.onnx"), options)


def rank(texts):
    tokens = tokenizer.encode_batch(texts)
    mask = np.array([item.attention_mask for item in tokens], dtype=np.int64)
    inputs = {
        "input_ids": np.array([item.ids for item in tokens], dtype=np.int64),
        "attention_mask": mask,
        "token_type_ids": np.zeros_like(mask),
    }
    hidden = model.run(None, {key.name: inputs[key.name] for key in model.get_inputs()})[0]
    pooled = (hidden * mask[:, :, None]).sum(axis=1)
    vectors = pooled / np.maximum(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-9)
    scores = vectors[1:] @ vectors[0]
    return int(scores.argmax()) if scores.max() >= 0.4 else -1


class Search(BaseHTTPRequestHandler):
    def do_POST(self):
        size = int(self.headers.get("Content-Length", "0"))
        if self.path != "/rank" or not 0 < size <= 250000:
            return self.send_error(400)
        rows = json.loads(self.rfile.read(size))
        if not 2 <= len(rows) <= 101 or not all(isinstance(row, str) for row in rows):
            return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(rank(rows)).encode())


if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 7315), Search).serve_forever()
