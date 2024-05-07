import React, { FC } from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import Typography from '@ui/Typography';
import theme from '@app/theme';
import { styles } from './styles';

import {
  IRestaurant,
  BookmarkIconButton,
  LocationIconButton,
  NavigationIconButton,
  RatingIconButton,
} from '@features/home';

interface IRestaurantCardProps {
  restaurant: IRestaurant;
}

const RestaurantCard: FC<IRestaurantCardProps> = ({ restaurant }) => {
  return (
    <View style={styles.card}>
      <TouchableOpacity>
        <Image source={{ uri: restaurant.imageUrl }} style={styles.image} />
      </TouchableOpacity>

      <View style={styles.infoContainer}>
        <View style={styles.topRow}>
          <View style={styles.nameContainer}>
            <TouchableOpacity>
              <Typography
                ellipsizeMode="tail"
                numberOfLines={1}
                style={styles.name}>
                {restaurant.restaurantName}
              </Typography>
            </TouchableOpacity>
          </View>

          <BookmarkIconButton
            color={theme.palette.primary}
            onPress={() => console.log('Click on bookmark')}
          />
        </View>

        {/*Todo: if we will have multiple cousin how we should show in this case*/}
        <View style={styles.bottomRow}>
          <LocationIconButton
            color={theme.palette.primary}
            onPress={() =>
              console.log(`Click on ${restaurant.multipleCategories[0]}`)
            }
            locationText={restaurant.multipleCategories[0] || ''}
          />

          <NavigationIconButton
            color={theme.palette.primary}
            onPress={() =>
              console.log(`Click on ${restaurant.distanceFromUser}`)
            }
            distanceText={restaurant.distanceFromUser}
          />

          <RatingIconButton
            color={theme.palette.primary}
            onPress={() =>
              console.log(
                `Click on rating: ${restaurant.rating} (${restaurant.reviewCount})`,
              )
            }
            ratingText={`${restaurant.rating} (${restaurant.reviewCount})`}
          />
        </View>
      </View>
    </View>
  );
};

export default RestaurantCard;
