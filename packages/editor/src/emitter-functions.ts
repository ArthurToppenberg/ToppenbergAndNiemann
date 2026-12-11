// Which colour of an emitter a channel makes: 0 red, 1 green, 2 blue, 3 the dimmer (the emitter is dark without it). Others, such as strobe, make none. An effect only drives the colours: it never writes the dimmer (3).

export const emitterFunctions: Record<string, 0 | 1 | 2 | 3 | undefined> = { red: 0, green: 1, blue: 2, dimmer: 3 };
