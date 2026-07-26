import type { QueueEntry } from '@/types';

/**
 * Disambiguates a patient's name if there are other patients in the active queue session
 * with the same first name.
 * 
 * Rules:
 * 1. Extract first name (first whitespace-separated word).
 * 2. Check if there is another entry in the queue with the same first name.
 * 3. If there is a collision:
 *    - If the name has a surname (more than one word), show "Surname, FirstName" (e.g. "Sharma, Ramesh").
 *    - If no surname, or the "Surname, FirstName" is still ambiguous, append the last 4 digits of their phone (e.g. "Ramesh (…1234)").
 *    - If no phone number is available, show the full name as-is.
 * 4. If no collision, show the full name as-is (e.g. "Ramesh Sharma").
 */
export function getDisambiguatedName(entry: QueueEntry, allEntries: QueueEntry[]): string {
  const patient = entry.patient;
  if (!patient || !patient.name) return '';

  const getFirstName = (fullName: string) => {
    return fullName.trim().split(/\s+/)[0]?.toLowerCase() || '';
  };

  const patientFirstName = getFirstName(patient.name);

  // Check if there is another patient with the same first name in the queue
  const hasCollision = allEntries.some(
    (other) => 
      other.id !== entry.id && 
      other.patient && 
      getFirstName(other.patient.name) === patientFirstName
  );

  if (!hasCollision) {
    return patient.name;
  }

  const parts = patient.name.trim().split(/\s+/);

  // Helper to format phone suffix
  const getPhoneSuffix = () => {
    if (patient.phone && patient.phone.length >= 4) {
      return ` (…${patient.phone.slice(-4)})`;
    }
    return '';
  };

  // If there's a surname (i.e. more than 1 part)
  if (parts.length > 1) {
    const firstName = parts[0];
    const surname = parts.slice(1).join(' ');
    const reversedName = `${surname}, ${firstName}`;

    // Check if the reversed name is still ambiguous with someone else
    const isReversedStillAmbiguous = allEntries.some((other) => {
      if (other.id === entry.id || !other.patient) return false;
      const otherParts = other.patient.name.trim().split(/\s+/);
      if (otherParts.length > 1) {
        const otherFirstName = otherParts[0];
        const otherSurname = otherParts.slice(1).join(' ');
        const otherReversed = `${otherSurname}, ${otherFirstName}`;
        return reversedName.toLowerCase() === otherReversed.toLowerCase();
      }
      return false;
    });

    if (!isReversedStillAmbiguous) {
      return reversedName;
    }

    // Fall back to Phone if reversed name is still ambiguous
    return `${reversedName}${getPhoneSuffix()}`;
  }

  // If single name only, append last 4 digits of phone
  const phoneSuffix = getPhoneSuffix();
  if (phoneSuffix) {
    return `${patient.name}${phoneSuffix}`;
  }

  return patient.name;
}
