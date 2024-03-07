import React, { ReactNode } from 'react';

import { View } from 'react-native';
import {
  BaseToast,
  ErrorToast,
  ToastConfig,
  ToastConfigParams,
} from 'react-native-toast-message';

import { styles } from './styles';
import DoneToastIcon from '@assets/icons/done-toast.svg';

export type CustomToastConfigParams = ToastConfigParams<{
  customIcon: ReactNode;
}>;

export const toastConfig: ToastConfig = {
  success: props => {
    const {
      props: { customIcon },
      ...otherProps
    }: CustomToastConfigParams = props || {};
    const IconComponent = customIcon || <DoneToastIcon />;

    return (
      <BaseToast
        {...props}
        style={[styles.successToast]}
        contentContainerStyle={styles.successToastContent}
        text1Style={styles.successToastText1}
        renderLeadingIcon={() => (
          <View style={styles.successToastIconContainer}>{IconComponent}</View>
        )}
        {...otherProps}
      />
    );
  },
  error: props => (
    <ErrorToast
      {...props}
      text1Style={styles.errorToastText1}
      text2Style={styles.errorToastText2}
    />
  ),
  // TODO: can create custom toast
  // tomatoToast: ({ text1, props }) => (
  //   <View style={styles.tomatoToast}>
  //     <Text>{text1}</Text>
  //     <Text>{props.uuid}</Text>
  //   </View>
  // ),
};
