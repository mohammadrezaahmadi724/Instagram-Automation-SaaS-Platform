export type AuthMethodsSetting = {
  phoneOtp: { enabled: boolean };
  emailPassword: {
    enabled: boolean;
    signupEnabled: boolean;
    requireEmailVerification: boolean;
  };
  emailOtp: { enabled: boolean };
  magicLink: { enabled: boolean };
};

export const defaultAuthMethodsSetting = (): AuthMethodsSetting => ({
  phoneOtp: { enabled: true },
  emailPassword: {
    enabled: true,
    signupEnabled: true,
    requireEmailVerification: true,
  },
  emailOtp: { enabled: false },
  magicLink: { enabled: false },
});

export const publicAuthMethodKeys = [
  'phoneOtp',
  'emailPassword',
  'emailOtp',
  'magicLink',
  'signupEnabled',
] as const;