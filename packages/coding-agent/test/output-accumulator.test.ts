import { unlink } from "node:fs/promises";
import { expect, it } from "vitest";
import { OutputAccumulator } from "../src/core/tools/output-accumulator.ts";

it("counts bytes omitted at both UTF-8 boundaries of saved output", async () => {
	const output = new OutputAccumulator({ maxBytes: 6 });
	output.append(Buffer.from("ab你界cd"));
	output.finish();
	await output.closeTempFile();
	const file = output.snapshot().fullOutputFile;
	if (file?.kind !== "saved") throw new Error("Expected output to be saved");
	try {
		// The head and tail each keep 2–4 bytes. Neither can fit a whole three-byte character.
		for (let maxBytes = 4; maxBytes <= 8; maxBytes++) {
			expect(await output.readFullOutput(maxBytes)).toEqual({
				content: "ab\n\n[... 6 bytes omitted ...]\n\ncd",
				truncated: true,
			});
		}
	} finally {
		await unlink(file.path);
	}
});
