/** Project delivery presets, not claims about platform-required dimensions. */
export const PRESETS = Object.freeze({
  'x-square': { width: 1080, height: 1080, fps: 30, bitrate: '6M' },
  'meta-feed': { width: 1080, height: 1350, fps: 30, bitrate: '6M' },
  'meta-vertical': { width: 1080, height: 1920, fps: 30, bitrate: '8M' },
});
export const PRESET_NAMES = Object.keys(PRESETS);

export function parseExportArgs(argv) {
  const options = { html: 'examples/index.html', preset: 'x-square', out: 'exports', silentAudio: false, stillsOnly: false };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (['--html', '--preset', '--out'].includes(arg)) {
      const value = argv[++index];
      if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value.`);
      options[arg.slice(2)] = value;
    } else if (arg === '--silent-audio') options.silentAudio = true;
    else if (arg === '--stills-only') options.stillsOnly = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!PRESET_NAMES.includes(options.preset) && options.preset !== 'all') throw new Error(`Unknown preset: ${options.preset}. Choose ${PRESET_NAMES.join(', ')}, or all.`);
  if (/^[a-z][a-z\d+.-]*:/i.test(options.html)) throw new Error('--html accepts a local file path, not a URL.');
  if (!/\.html?$/i.test(options.html)) throw new Error('--html must name an HTML file.');
  return options;
}
