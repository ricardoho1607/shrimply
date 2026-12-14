// Illustrative sampling days, oldest first. A missing feed or water log isn't a zero reading.
type Sample = { doc: number; weight: number; feed: number | null };
type PondRecords = {
  id: string;
  area: number;
  stocked: number;
  population: number;
  totalFeed: number;
  water: { oxygen: number; ph: number } | null;
  samples: Sample[];
};

function examplePond(records: PondRecords) {
  const samples = records.samples.map((sample, index) => {
    const previous = records.samples[index - 1];
    const adg = previous ? (sample.weight - previous.weight) / (sample.doc - previous.doc) : null;
    return { ...sample, adg };
  });
  const latest = samples[samples.length - 1];
  return {
    ...records,
    samples,
    latest,
    metrics: {
      doc: latest.doc,
      adg: latest.adg ?? 0,
      biomass: records.population * latest.weight / 1000,
      sr: records.population / records.stocked * 100,
    },
  };
}

export type ExamplePond = ReturnType<typeof examplePond>;

export const examplePonds = [
  examplePond({
    id: 'A1', area: 1027, stocked: 92430, population: 85405, totalFeed: 1975,
    water: { oxygen: 5.2, ph: 7.8 },
    samples: [
      { doc: 33, weight: 9.2, feed: 21 },
      { doc: 41, weight: 11, feed: 24 },
      { doc: 49, weight: 13.2, feed: 28 },
      { doc: 57, weight: 15.6, feed: 31 },
      { doc: 62, weight: 17.63, feed: 34 },
      { doc: 65, weight: 18.5, feed: 38 },
    ],
  }),
  examplePond({
    id: 'A2', area: 1250, stocked: 100000, population: 95000, totalFeed: 941,
    water: null,
    samples: [
      { doc: 7, weight: 1.1, feed: 5 },
      { doc: 14, weight: 2.3, feed: 8 },
      { doc: 21, weight: 3.9, feed: 13 },
      { doc: 28, weight: 5.6, feed: 17 },
      { doc: 35, weight: 7.33, feed: 21 },
      { doc: 42, weight: 8.8, feed: 24 },
    ],
  }),
  examplePond({
    id: 'A3', area: 1000, stocked: 100000, population: 90118, totalFeed: 3024,
    water: { oxygen: 5.9, ph: 8.1 },
    samples: [
      { doc: 48, weight: 12.9, feed: 29 },
      { doc: 55, weight: 15.2, feed: 32 },
      { doc: 62, weight: 17.8, feed: 37 },
      { doc: 69, weight: 20.6, feed: 42 },
      { doc: 76, weight: 23.23, feed: 46 },
      { doc: 83, weight: 25.4, feed: 49 },
    ],
  }),
];
