import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';

interface TrackingMapProps {
    location: { latitude: number; longitude: number; heading?: number } | null;
    isConnected: boolean;
    style: any;
}

export default function TrackingMap({ location, isConnected, style }: TrackingMapProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isFollowing, setIsFollowing] = useState(true); // Toggle for auto-follow
    const [mapInitialized, setMapInitialized] = useState(false);

    // Initial Map HTML with Leaflet.js - starts at default location
    const mapHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body { margin: 0; padding: 0; }
          #map { width: 100%; height: 100vh; }
          /* Navigation Arrow Style */
          .nav-arrow {
            width: 30px;
            height: 30px;
            display: flex;
            justify-content: center;
            align-items: center;
            transition: transform 0.3s ease; /* Smooth rotation */
          }
          .nav-arrow svg {
            width: 100%;
            height: 100%;
            filter: drop-shadow(0 3px 5px rgba(0,0,0,0.3));
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([30.0444, 31.2357], 16);
          var userHasInteracted = false;
          var isFollowing = true;
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          // Detect when user manually moves/zooms the map
          map.on('dragstart', function() { userHasInteracted = true; });
          map.on('zoomstart', function(e) { 
            // Only mark as interacted if zoom was manual (not programmatic)
            if (e.originalEvent) userHasInteracted = true; 
          });

          // Custom Navigation Arrow Icon
          var arrowIcon = L.divIcon({
            className: 'custom-div-icon',
            html: '<div class="nav-arrow" id="marker-arrow"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L4.5 20.29C4.24 21.03 5.07 21.68 5.76 21.34L12 18.5L18.24 21.34C18.93 21.68 19.76 21.03 19.5 20.29L12 2Z" fill="#3B82F6" stroke="white" stroke-width="2"/></svg></div>',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          });

          var marker = null;
          var firstUpdate = true;

          // Handle updates from React Native
          window.addEventListener('message', function(event) {
            try {
              var data = JSON.parse(event.data);
              if (data.type === 'updateLocation') {
                var newLatLng = [data.latitude, data.longitude];
                var heading = data.heading || 0;

                // Create marker if not exists
                if (!marker) {
                  marker = L.marker(newLatLng, {icon: arrowIcon}).addTo(map);
                }

                // Move marker smoothly (always update marker position)
                marker.setLatLng(newLatLng);

                // Rotate arrow
                var arrowEl = document.getElementById('marker-arrow');
                if (arrowEl) {
                  arrowEl.style.transform = 'rotate(' + heading + 'deg)';
                }

                // Only pan to location on first update OR if user hasn't interacted and following is enabled
                if (firstUpdate) {
                  map.setView(newLatLng, 16);
                  firstUpdate = false;
                } else if (data.isFollowing && !userHasInteracted) {
                  map.panTo(newLatLng, { animate: true, duration: 0.5 });
                }
              } else if (data.type === 'centerOnMarker') {
                // Manually re-center when user clicks button
                if (marker) {
                  map.setView(marker.getLatLng(), map.getZoom());
                  userHasInteracted = false;
                }
              } else if (data.type === 'setFollowing') {
                isFollowing = data.value;
                if (data.value) userHasInteracted = false;
              }
            } catch (e) {
              console.error('Error handling message', e);
            }
          });
        </script>
      </body>
      </html>
    `;

    // Send location updates to iframe without reloading
    useEffect(() => {
        if (location && iframeRef.current && iframeRef.current.contentWindow) {
            const message = JSON.stringify({
                type: 'updateLocation',
                latitude: location.latitude,
                longitude: location.longitude,
                heading: location.heading || 0,
                isFollowing: isFollowing
            });
            iframeRef.current.contentWindow.postMessage(message, '*');
        }
    }, [location, isFollowing]);

    const handleCenterOnMarker = () => {
        if (iframeRef.current && iframeRef.current.contentWindow) {
            iframeRef.current.contentWindow.postMessage(JSON.stringify({ type: 'centerOnMarker' }), '*');
        }
    };

    const toggleFollowing = () => {
        const newValue = !isFollowing;
        setIsFollowing(newValue);
        if (iframeRef.current && iframeRef.current.contentWindow) {
            iframeRef.current.contentWindow.postMessage(JSON.stringify({ type: 'setFollowing', value: newValue }), '*');
        }
    };

    if (!location) {
        return (
            <View style={[style, styles.container]}>
                <Text style={styles.text}>Waiting for location...</Text>
                <Text style={styles.subtext}>
                    Status: {isConnected ? 'Connected' : 'Disconnected'}
                </Text>
            </View>
        );
    }

    return (
        <View style={style}>
            <iframe
                ref={iframeRef}
                width="100%"
                height="100%"
                frameBorder="0"
                srcDoc={mapHtml}
                style={{ border: 0 }}
            />
            {/* Center Button */}
            <TouchableOpacity 
                style={styles.centerButton} 
                onPress={handleCenterOnMarker}
            >
                <Text style={styles.centerButtonText}>📍</Text>
            </TouchableOpacity>
            {/* Follow Toggle */}
            <TouchableOpacity 
                style={[styles.followButton, isFollowing ? styles.followActive : styles.followInactive]} 
                onPress={toggleFollowing}
            >
                <Text style={styles.followButtonText}>{isFollowing ? '🔒' : '🔓'}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    subtext: {
        fontSize: 14,
        color: '#666',
    },
    centerButton: {
        position: 'absolute',
        bottom: 80,
        right: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    centerButtonText: {
        fontSize: 20,
    },
    followButton: {
        position: 'absolute',
        bottom: 130,
        right: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    followActive: {
        backgroundColor: '#4CAF50',
    },
    followInactive: {
        backgroundColor: '#fff',
    },
    followButtonText: {
        fontSize: 18,
    },
});
