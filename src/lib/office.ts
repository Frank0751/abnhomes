/**
 * The office inbox. Every staff alert and website enquiry is emailed here,
 * whatever the individual staff settings, and replies to the app's emails
 * come back here. OFFICE_EMAIL in the environment overrides it.
 */
export const OFFICE_EMAIL = process.env.OFFICE_EMAIL || 'abnhomesltd@gmail.com'
