import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { authApi } from '../../api/auth';
import { ApiError } from '../../api/client';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { describedBy, Field, Input, PasswordInput } from '../../components/ui/Field';
import { applyServerFieldErrors, errorMessage } from '../../utils/errors';
import { AuthLayout, authStyles as styles } from './AuthLayout';

// Mirrors dto/register_request.ts, plus a confirmation field that never leaves the browser.
const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name cannot be longer than 100 characters'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter your email address')
      .max(255, 'Email cannot be longer than 255 characters')
      .pipe(z.email('Enter a valid email address')),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(100, 'Password cannot be longer than 100 characters'),
    confirmPassword: z.string().min(1, 'Repeat your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setFormError(null);
    try {
      await authApi.register({ name, email, password });
      // Registration does not sign the user in: they continue to the sign-in screen.
      navigate('/login', { replace: true, state: { registeredEmail: email.toLowerCase() } });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError('email', { type: 'server', message: 'An account with this email already exists.' });
      } else if (!applyServerFieldErrors(error, setError, ['name', 'email', 'password'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <AuthLayout
      title="Create an account"
      subtitle="New accounts start with Customer access. An administrator assigns staff roles."
      documentTitle="Create an account"
    >
      {formError && (
        <div className={styles.alerts}>
          <Alert tone="danger">{formError}</Alert>
        </div>
      )}

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Field label="Full name" htmlFor="register-name" error={errors.name?.message}>
          <Input
            id="register-name"
            autoComplete="name"
            autoFocus
            invalid={Boolean(errors.name)}
            aria-describedby={describedBy('register-name', errors.name?.message)}
            {...register('name')}
          />
        </Field>

        <Field label="Email" htmlFor="register-email" error={errors.email?.message}>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@pharmacy.com"
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy('register-email', errors.email?.message)}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="register-password" error={errors.password?.message} hint="At least 8 characters.">
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy('register-password', errors.password?.message, true)}
            {...register('password')}
          />
        </Field>

        <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="register-confirm"
            autoComplete="new-password"
            invalid={Boolean(errors.confirmPassword)}
            aria-describedby={describedBy('register-confirm', errors.confirmPassword?.message)}
            {...register('confirmPassword')}
          />
        </Field>

        <Button type="submit" variant="primary" size="lg" block loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className={styles.switch}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
