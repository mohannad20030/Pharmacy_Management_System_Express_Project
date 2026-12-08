import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { describedBy, Field, Input, PasswordInput } from '../../components/ui/Field';
import { applyServerFieldErrors, errorMessage } from '../../utils/errors';
import { AuthLayout, authStyles as styles } from './AuthLayout';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Enter your password'),
});

type LoginValues = z.infer<typeof loginSchema>;

interface LoginState {
  from?: string;
  registeredEmail?: string;
}

export function LoginPage() {
  const { login, endReason } = useAuth();
  const location = useLocation();
  const state = (location.state as LoginState | null) ?? {};
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: state.registeredEmail ?? '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values);
      // <GuestOnly> sends the user on to where they were going.
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('The email or password is incorrect.');
      } else if (!applyServerFieldErrors(error, setError, ['email', 'password'])) {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <AuthLayout title="Sign in" subtitle="Use your pharmacy account to continue." documentTitle="Sign in">
      {(state.registeredEmail || endReason || formError) && (
        <div className={styles.alerts}>
          {state.registeredEmail && !formError && (
            <Alert tone="success" title="Account created">
              Sign in with your new account. New accounts start with Customer access; an administrator assigns staff roles.
            </Alert>
          )}
          {endReason === 'expired' && !formError && !state.registeredEmail && (
            <Alert tone="warning" title="Your session has expired">
              Sign in again to continue where you left off.
            </Alert>
          )}
          {endReason === 'signed-out' && !formError && !state.registeredEmail && (
            <Alert tone="neutral">You have been signed out.</Alert>
          )}
          {formError && <Alert tone="danger">{formError}</Alert>}
        </div>
      )}

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Field label="Email" htmlFor="login-email" error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus={!state.registeredEmail}
            placeholder="name@pharmacy.com"
            invalid={Boolean(errors.email)}
            aria-describedby={describedBy('login-email', errors.email?.message)}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            autoFocus={Boolean(state.registeredEmail)}
            invalid={Boolean(errors.password)}
            aria-describedby={describedBy('login-password', errors.password?.message)}
            {...register('password')}
          />
        </Field>

        <Button type="submit" variant="primary" size="lg" block loading={isSubmitting} iconRight={<ArrowRight />}>
          Sign in
        </Button>
      </form>

      <p className={styles.switch}>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
