import { z } from 'zod/v4';
import { personNameSchema } from '../../utils/personName.js';

// Names typed into the Add New Personnel / Register Personnel forms.
// Empty values are allowed here; required-field checks stay with the caller.
export const personnelNamesSchema = z.object({
  first_name: personNameSchema('First name'),
  last_name: personNameSchema('Last name'),
  middle_name: personNameSchema('Middle name').nullish(),
});
