export const EMAIL_DOMAIN = '@potros.itson.edu.mx';
export const toEmail = (username: string) => username.trim().toLowerCase() + EMAIL_DOMAIN;
