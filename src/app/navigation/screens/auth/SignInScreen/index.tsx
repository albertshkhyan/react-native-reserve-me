import React from 'react';
import {SignInForm} from '@features/auth';
import InsetAwareContainer from '@app/navigation/components/InsetAwareContainer';

const SignInScreen = () => (
    <InsetAwareContainer>
        <SignInForm/>
    </InsetAwareContainer>
);

export default SignInScreen;
