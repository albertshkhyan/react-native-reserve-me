import React from 'react';
import {SignInForm} from '@features/auth';
import InsetAwareContainer from '@app/navigation/components/InsetAwareContainer';

// Required only in development builds, so release bundles never include the
// quick-login panel or the mock accounts it references.
const DevQuickLogin: React.ComponentType | null = __DEV__
    ? require('@features/session/DevQuickLogin').default
    : null;

const SignInScreen = () => (
    <InsetAwareContainer>
        <SignInForm/>
        {DevQuickLogin && <DevQuickLogin/>}
    </InsetAwareContainer>
);

export default SignInScreen;
