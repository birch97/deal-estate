# Meme avatar packs (side project)

Three packs of parody avatars live in `avatar-packs.js`. The game does not load them yet.
Preview them in `avatar-lab.html`; tap the reaction buttons to see cheer, sad and wave.

| Pack | Avatars |
| --- | --- |
| Brainrot Block | Mewing Max, NPC Ned, Aura Farmer, Corn Final Boss, Croccodillo Croissantino, Pinguino Tostapane, Skull Emoji |
| Executive Branch | The Founding Wig, Senator Filibuster, Secret Service Sam, Landslide Larry, Pardoned Turkey, Vice Eagle |
| Knockoff Legends | Sherlock Homes, Count Rentula, Frankenrenter, Robin Hoodie, Genie of the Lease, Captain Foreclosure |

Each avatar uses the same `{ name, blurb, color, build() }` shape as `avatars.js`.
To ship a pack, load `avatar-packs.js` after `avatars.js` and call `AV_PACKS.install('brainrot')`
(or `executive`, `legends`); it appends the pack to `AV.LIST`. Saved avatar indexes for the
five originals stay the same because packs are only appended.

## Guardrails used

These are design choices to keep clear of known risks, not legal advice. Have a lawyer look
before a paid or featured release.

- **No real people.** The presidential pack is job archetypes (powdered wig, podium, earpiece,
  campaign boater, the turkey pardon tradition, a bald eagle). None is named after, or styled on,
  any real president or politician, living or dead. Right-of-publicity claims cover name and
  likeness, so keep it that way: no signature hairstyles, catchphrases or names of real people.
- **No studio characters.** Knockoff Legends only riffs on public-domain literature and folklore
  (Holmes stories, Dracula, Frankenstein, Robin Hood, the lamp genie, pirates). It avoids
  studio-owned designs: no flat-topped head and neck bolts for the monster, no blue genie,
  no specific film costume.
- **No named viral characters.** Brainrot avatars use slang (sigma, mewing, NPC, aura, final boss,
  "I'm dead") and original creature-object hybrids in the same spirit. They are not copies of any
  named meme character, several of which have trademark filings, and use no streamer names.
- Brand check: `node scripts/check-brand.mjs` still passes.
