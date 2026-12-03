import PasswordField from './PasswordField';
import PasswordStrength from './PasswordStrength';

/**
 * New password + live policy checklist + confirmation.
 * Validate with `validateNewPassword` from utils/passwordPolicy.
 */
export default function NewPasswordFields({ values, onChange, errors = {}, email, idPrefix = '' }) {
  return (
    <>
      <PasswordField
        id={`${idPrefix}new-password`}
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        value={values.newPassword}
        onChange={onChange}
        error={errors.newPassword}
      />
      <PasswordStrength password={values.newPassword} email={email} />
      <PasswordField
        id={`${idPrefix}confirm-password`}
        name="confirmPassword"
        label="Confirm new password"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={onChange}
        error={errors.confirmPassword}
      />
    </>
  );
}
