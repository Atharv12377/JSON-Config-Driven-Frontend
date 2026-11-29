/** Evaluate ordered transition rules. The first matching rule wins. */
export function evaluateTransitions(formData, transitions = []) {
  for (const transition of transitions) {
    if (!transition.condition) return transition.target;
    const { field, operator, value } = transition.condition;
    const actual = formData[field];
    let matches = false;

    switch (operator) {
      case 'eq': matches = actual === value; break;
      case 'neq': matches = actual !== value; break;
      case 'gt': matches = Number(actual) > Number(value); break;
      case 'lt': matches = Number(actual) < Number(value); break;
      default: matches = false;
    }
    if (matches) return transition.target;
  }
  return null;
}
