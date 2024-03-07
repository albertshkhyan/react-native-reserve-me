import React, {useState} from 'react';
import {TouchableOpacity} from 'react-native';
import Eye from '@assets/icons/eye.svg';
import EyeActive from '@assets/icons/eye-active.svg';
import {SvgProps} from 'react-native-svg';
import {useTheme} from '@hooks/useTheme';

console.log('Eye, EyeActive', Eye, EyeActive);


const useTogglePasswordVisibility = () => {
    const [isVisible, setIsVisible] = useState(false);
    const {theme} = useTheme();

    const toggleVisibility = () => {
        setIsVisible(!isVisible);
    };

    const ToggleIcon = (props: SvgProps) =>  (
        <TouchableOpacity onPress={toggleVisibility}>
            {isVisible ? <EyeActive color={theme.palette.common.gray[400]} {...props} /> : <Eye color={theme.palette.common.gray[400]} {...props}/>}
        </TouchableOpacity>
    );

    return {
        isPasswordVisible: isVisible,
        ToggleIcon,
    };
};


export default useTogglePasswordVisibility;
