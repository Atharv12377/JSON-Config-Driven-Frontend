export function resourceOptions(field) {
  if (field?.fieldType === 'seatMap') {
    return field.rows.flatMap((row) => Array.from({ length: field.seatsPerRow }, (_, index) => {
      const seat = `${row}${index + 1}`;
      return { value: seat, label: seat, row };
    }));
  }
  return field?.options ?? [];
}
