/**
 * evaluateTransitions.js
 *
 * Pure function — no React, no side-effects. Given:
 *   - formData:    the complete key→value map of everything the user has entered
 *   - transitions: the transitions[] array from the current step's config
 *
 * Returns: the stepId (string) the engine should navigate to next.
 *
 * How it works:
 *   Transitions are evaluated top-to-bottom.
 *   The first transition whose `condition` passes wins.
 *   A transition with no `condition` always passes — it acts as the default/fallback.
 *
 * Supported operators:
 *   "eq"  — field value equals the given value (strict equality)
 *   "neq" — field value does NOT equal the given value
 *   "gt"  — field value is greater than the given value (numeric)
 *   "lt"  — field value is less than the given value (numeric)
 *
 * Example transition array from flight-booking.json:
 *   [
 *     { "condition": { "field": "tripType", "operator": "eq", "value": "round-trip" }, "target": "return-dates" },
 *     { "target": "passenger-details" }   ← default, no condition
 *   ]
 */
export function evaluateTransitions(formData, transitions) {
  for (const transition of transitions) {
    // No condition means this is an unconditional "go here" transition
    if (!transition.condition) {
      return transition.target;
    }

    const { field, operator, value } = transition.condition;
    const actual = formData[field];

    let conditionMet = false;
    switch (operator) {
      case 'eq':
        conditionMet = actual === value;
        break;
      case 'neq':
        conditionMet = actual !== value;
        break;
      case 'gt':
        conditionMet = Number(actual) > Number(value);
        break;
      case 'lt':
        conditionMet = Number(actual) < Number(value);
        break;
      default:
        // Unknown operator — treat as false so we fall through to the next transition
        conditionMet = false;
    }

    if (conditionMet) {
      return transition.target;
    }
  }

  // If no transition matched at all (shouldn't happen with a well-formed config),
  // return null so the engine can handle it gracefully.
  return null;
}
