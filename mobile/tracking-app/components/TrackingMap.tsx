import React from 'react';
import { Platform, View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { MAP_CONSTANTS } from '../utils/config';

interface TrackingMapProps {
  location: { latitude: number; longitude: number; heading?: number } | null;
  isConnected: boolean;
  style: any;
}

export default function TrackingMap({ location, isConnected, style }: TrackingMapProps) {
  const mapRef = React.useRef<MapView>(null);

  React.useEffect(() => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    }
  }, [location]);

  return (
    <MapView
      ref={mapRef}
      style={style}
      initialRegion={{
        latitude: MAP_CONSTANTS.CENTER.latitude,
        longitude: MAP_CONSTANTS.CENTER.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
      minZoomLevel={MAP_CONSTANTS.MIN_ZOOM}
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
