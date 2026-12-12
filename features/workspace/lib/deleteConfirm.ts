// Typed-name delete confirmation: the person types or pastes the item's name. Spaces at either end are ignored (they
// are easy to pick up when copying); everything else, including letter case, must match exactly.
export const deleteNameMatches = (typed: string, name: string) => typed.trim() !== '' && typed.trim() === name.trim();
