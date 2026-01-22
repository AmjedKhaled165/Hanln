import React from 'react';
import { Platform } from 'react-native';
import { View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';

interface TrackingMapProps {
  location: { latitude: number; longitude: number; heading?: number } | null;
  isConnected: boolean;
  style: any;
}

export default function TrackingMap({ location, isConnected, style }: TrackingMapProps) {
  // Arrow icon (SVG or simple shape) could be used here. 
  // For simplicity, we can use a custom view or image as the marker.
  // Using a flat="true" marker allows it to rotate with the map/heading.

  return (
    <MapView
      style={style}
      initialRegion={location ? {
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      } : undefined}
      mapType={Platform.OS === 'android' ? "none" : "standard"}
    >
      <UrlTile
        urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maximumZ={19}
        flipY={false}
      />

      {location && (
        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          anchor={{ x: 0.5, y: 0.5 }}
          rotation={location.heading || 0}
          flat={true} // Makes the marker rotate with the map and stay flat on the ground
        >
          <View style={{
            width: 24,
            height: 24,
            backgroundColor: isConnected ? '#4CAF50' : '#F44336',
            borderRadius: 12,
            borderWidth: 2,
            borderColor: 'white',
            justifyContent: 'center',
            alignItems: 'center',
            transform: [{ rotate: '0deg' }] // Initial rotation if using an arrow image
          }}>
            {/* Simple Arrow Shape using Views */}
            <View style={{
              width: 0,
              height: 0,
              borderLeftWidth: 6,
              borderRightWidth: 6,
              borderBottomWidth: 10,
              borderStyle: 'solid',
              backgroundColor: 'transparent',
              borderLeftColor: 'transparent',
              borderRightColor: 'transparent',
              borderBottomColor: 'white',
              marginBottom: 2
            }} />
          </View>
        </Marker>
      )}
    </MapView>
  );
}
