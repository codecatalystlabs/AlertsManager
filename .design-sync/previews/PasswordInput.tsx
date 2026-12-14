import { Button, Field, Input, PasswordInput } from "moh-alerts-ui";

export const SignIn = () => (
  <div className="grid gap-4">
    <Field label="Username" hint="Your username, not your email address.">
      <Input defaultValue="example.user" autoComplete="off" className="h-10" />
    </Field>
    <Field label="Password">
      <PasswordInput defaultValue="example-password" autoComplete="off" className="h-10" />
    </Field>
    <Button className="w-full">Sign in</Button>
  </div>
);

export const ChangePassword = () => (
  <div className="grid gap-4">
    <Field label="New password" hint="At least 8 characters.">
      <PasswordInput defaultValue="example-password" autoComplete="off" className="h-9" />
    </Field>
    <Field label="Confirm new password" error="The two passwords do not match.">
      <PasswordInput defaultValue="measles-arau" autoComplete="off" className="h-9" />
    </Field>
  </div>
);

export const EmptyAndDisabled = () => (
  <div className="grid gap-4">
    <Field label="Password" optional hint="Blank = default password. The user can change it from their profile.">
      <PasswordInput placeholder="Leave blank to use the default" autoComplete="off" />
    </Field>
    <Field label="Password" hint="Managed by MoH single sign-on.">
      <PasswordInput defaultValue="••••••••" disabled />
    </Field>
  </div>
);
