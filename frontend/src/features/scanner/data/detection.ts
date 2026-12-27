export function screenshotScore(
  filename: string,
  folder: string,
  mime: string,
  include = '',
  exclude = '',
) {
  const contains = (list: string) =>
    list
      .toLowerCase()
      .split(',')
      .some((x) => x.trim() !== '' && x.trim() === folder.toLowerCase());
  if (!/^image\/(png|jpe?g|webp|heic|heif)$/i.test(mime) || contains(exclude)) return 0;
  if (contains(include)) return 1;
  if (/^(?:screen[ _-]?(?:shots?|captures?)|截屏|屏幕截图|स्क्रीनशॉट)$/i.test(folder)) return 0.95;
  if (/^(?:screen[ _-]?(?:shot|capture)|screencap)(?:[ _.-]|\d)/i.test(filename)) return 0.85;
  return 0;
}
