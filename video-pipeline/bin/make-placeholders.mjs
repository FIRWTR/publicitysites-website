#!/usr/bin/env node
import { makePlaceholderAudio } from "../lib/placeholders.mjs";

// Rebuilds the placeholder music bed and whoosh in assets/.
await makePlaceholderAudio();
console.log("Wrote assets/music/placeholder-bed.mp3 and assets/sfx/whoosh.mp3");
