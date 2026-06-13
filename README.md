

A tiny Chrome/Brave extension that boosts HTML5 video and audio volume without changing fullscreen behavior.

## Install in Brave or Chrome
NB: Click code and download zip, extract the files and then follow these instructions.
1. Open `brave://extensions` or `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder: `C:\Users\oswan\Projects\more_volume`.
5. Open YouTube or another streaming page, click the More Volume extension, and move the slider.

## Notes

- The extension stores a separate boost level for each hostname.
- `100%` is normal volume, `250%` is the Boost preset, and the slider goes up to `600%`.
- Some DRM-heavy players may block Web Audio routing. YouTube and ordinary HTML5 players should work.
- This extension does not call browser fullscreen APIs or modify video layout, so YouTube's normal fullscreen button should keep behaving normally.
