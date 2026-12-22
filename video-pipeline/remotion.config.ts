import { Config } from "@remotion/cli/config";

// Settings used by `npm run studio`. The new-short command sets the same
// values itself in lib/render.mjs.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setCodec("h264");
