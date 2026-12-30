# Sound field

A 3D game where you find animals by ear. Something calls from the grass, you turn until it sounds dead ahead, then you point. The closer you are, the more you score.

[Play it in your browser](https://apparlim.github.io/sound-field/)

![Turning toward a sound and finding a dog](screenshots/play.gif)

I built it after reading through [AV3D-Harness](https://github.com/yoyomimi/av3d-harness), a research repo about making 3D scenes sound as real as they look. That project needs a GPU and a pile of setup. I wanted to play with the same idea in a browser tab.

Wear headphones. Speakers won't work, because both ears end up hearing everything.

## Running it

The link at the top is the quickest way. If you want your own copy:

```bash
git clone https://github.com/Apparlim/sound-field.git
cd sound-field
```

Now open `index.html`. There's no install and no build step.

## Playing

- Drag or use the left and right arrow keys to turn
- Press Space to point
- Press R to hear the sound again (you get 3 listens)

![Mira listening for a sound](screenshots/listening.jpg)

There are four levels. Meadow keeps every sound in front of you, so start there. Forest puts them behind you too. Cave adds echoes, and in Chase the animal moves while it calls and you have to say where it stopped.

Front and back are easy to mix up. If you're stuck, turn a little to the right while the animal is calling. A sound in front drifts to your left ear. One behind you drifts to your right.

![Finding the owl](screenshots/owl.jpg)

You get five sounds per level and a score out of 500.

![A finished level with 490 points](screenshots/result.jpg)

## How it works

There are no audio files in here. `sounds.js` builds each animal call from basic waves, noise and a few filters. The browser's Web Audio panner then changes what each ear hears based on where the animal is. It uses HRTF, which is a model of how your head and ears shape sound.

The field is a 3D scene made with three.js, but your browser never runs it. My first version did, and it kept crashing the graphics on my laptop. Since the camera only turns on the spot, I now render the whole view ahead of time and save it as one wide picture. The game draws that on a normal 2D canvas, with Mira, the animals and some moving grass on top. It loads faster and works without a graphics card.

- `logic.js` has the levels, the scoring and where things hide
- `sounds.js` has the animal calls and the 3D audio
- `view.js` draws the field and everything in it
- `pictures/` has the rendered images
- `art/` has the 3D scene and the script that makes those images
- `icons.js` holds the small animal pictures
- `game.js` connects all of it to the buttons and text

To run the tests for the scoring and the sounds:

```bash
node --test
```

## Limitations

- The 3D audio uses one average head shape, so it'll be more convincing for some people than others. Front versus back is the weakest part.
- It hasn't been tested on many real phones yet.
- Most of the grass and all the trees stand still, since they're part of the picture. Only the grass near you moves.
- Best scores live in your browser. Clear your site data and they're gone.
- You can't play it without hearing in both ears. I don't have a good answer for that yet.

## Todo

- More animals
- Wind and rain in the background to make it harder
- Two players taking turns

## Credits

[three.js](https://threejs.org) (MIT) and the [Jost](https://indestructibletype.com/Jost.html) font (OFL). Copies of three.js (in `art/vendor/`) and Jost (in `vendor/`) come with their licenses.

Everything else is mine, under the [MIT license](LICENSE).
