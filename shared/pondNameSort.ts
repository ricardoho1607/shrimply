type NamedPond = { pondName: string };

function numericNameCompare() {
  try {
    return new Intl.Collator(undefined, { numeric: true }).compare;
  } catch {
    // Older runtimes may lack Intl or numeric collation support.
    return (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });
  }
}

// Resolve the current locale once per operation, only if a comparison is needed.
export function createNumericNameComparator() {
  let compare: ReturnType<typeof numericNameCompare> | undefined;
  return (a: string, b: string) => {
    compare ??= numericNameCompare();
    return compare(a, b);
  };
}

export function createPondNameComparator() {
  const compare = createNumericNameComparator();
  return (a: NamedPond, b: NamedPond) => compare(a.pondName, b.pondName);
}
