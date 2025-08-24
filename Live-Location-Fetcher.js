// a comprehensive React component that fetches and displays the user's live location with real-time updates, error handling, and a visual map display.

import React, { useState, useEffect, useRef } from 'react';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import './LocationTracker.css';

const LocationTracker = () => {
  // State for location data
  const [currentLocation, setCurrentLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [locationStatus, setLocationStatus] = useState('idle'); // idle, loading, success, error
  const [permissionStatus, setPermissionStatus] = useState('unknown'); // unknown, granted, denied, prompt
  const [showInfoWindow, setShowInfoWindow] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [timestamp, setTimestamp] = useState(null);
  const [speed, setSpeed] = useState(null);
  const [heading, setHeading] = useState(null);
  const [locationHistory, setLocationHistory] = useState([]);
  
  // Refs for watch position and maps
  const watchIdRef = useRef(null);
  const mapRef = useRef(null);
  
  // Map configuration
  const mapContainerStyle = {
    width: '100%',
    height: '400px',
  };
  
  const defaultCenter = {
    lat: 0,
    lng: 0,
  };
  
  const mapOptions = {
    disableDefaultUI: false,
    zoomControl: true,
    mapTypeControl: true,
    streetViewControl: false,
    fullscreenControl: true,
  };
  
  // Function to check geolocation permission status
  const checkGeolocationPermission = async () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      setLocationStatus('error');
      setPermissionStatus('unsupported');
      return false;
    }
    
    try {
      const permissionResult = await navigator.permissions.query({ name: 'geolocation' });
      setPermissionStatus(permissionResult.state);
      
      permissionResult.onchange = () => {
        setPermissionStatus(permissionResult.state);
      };
      
      return permissionResult.state === 'granted' || permissionResult.state === 'prompt';
    } catch (error) {
      console.error('Error checking geolocation permission:', error);
      // If permissions API is not supported, we'll try to use geolocation directly
      return true;
    }
  };
  
  // Function to start tracking location
  const startLocationTracking = async () => {
    if (watchIdRef.current) return; // Already tracking
    
    setLocationStatus('loading');
    
    const permissionAvailable = await checkGeolocationPermission();
    if (!permissionAvailable) return;
    
    const options = {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0,
    };
    
    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => handlePositionSuccess(position),
        (error) => handlePositionError(error),
        options
      );
    } catch (error) {
      console.error('Error starting location tracking:', error);
      setLocationError('Failed to start location tracking.');
      setLocationStatus('error');
    }
  };
  
  // Function to handle successful position update
  const handlePositionSuccess = (position) => {
    const { latitude, longitude, accuracy, heading, speed } = position.coords;
    const timestamp = position.timestamp;
    
    // Format coordinates
    const locationData = {
      lat: latitude,
      lng: longitude,
      timestamp: new Date(timestamp),
    };
    
    // Update state
    setCurrentLocation(locationData);
    setAccuracy(accuracy);
    setSpeed(speed);
    setHeading(heading);
    setTimestamp(new Date(timestamp));
    setLocationError(null);
    setLocationStatus('success');
    
    // Add to location history (keep last 10 positions)
    setLocationHistory(prevHistory => {
      const newHistory = [locationData, ...prevHistory];
      return newHistory.slice(0, 10);
    });
    
    // Center map if we have a map reference
    if (mapRef.current) {
      mapRef.current.panTo({ lat: latitude, lng: longitude });
    }
  };
  
  // Function to handle position error
  const handlePositionError = (error) => {
    setLocationStatus('error');
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        setLocationError('User denied the request for geolocation.');
        setPermissionStatus('denied');
        break;
      case error.POSITION_UNAVAILABLE:
        setLocationError('Location information is unavailable.');
        break;
      case error.TIMEOUT:
        setLocationError('The request to get location timed out.');
        break;
      default:
        setLocationError('An unknown error occurred.');
        break;
    }
  };
  
  // Function to stop tracking location
  const stopLocationTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };
  
  // Start tracking when component mounts
  useEffect(() => {
    startLocationTracking();
    
    // Clean up on unmount
    return () => {
      stopLocationTracking();
    };
  }, []);
  
  // Get a single location update
  const getOneTimeLocation = () => {
    setLocationStatus('loading');
    
    navigator.geolocation.getCurrentPosition(
      (position) => handlePositionSuccess(position),
      (error) => handlePositionError(error),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };
  
  // Format coordinates for display
  const formatCoordinates = (lat, lng) => {
    if (!lat || !lng) return 'Unknown';
    
    const latDirection = lat >= 0 ? 'N' : 'S';
    const lngDirection = lng >= 0 ? 'E' : 'W';
    
    const formattedLat = `${Math.abs(lat).toFixed(6)}° ${latDirection}`;
    const formattedLng = `${Math.abs(lng).toFixed(6)}° ${lngDirection}`;
    
    return `${formattedLat}, ${formattedLng}`;
  };
  
  // Handle map load
  const handleMapLoad = (map) => {
    mapRef.current = map;
  };
  
  // Reset and retry
  const handleRetry = () => {
    setLocationError(null);
    setLocationStatus('idle');
    stopLocationTracking();
    startLocationTracking();
  };
  
  // Render the component
  return (
    <div className="location-tracker">
      <h2>Student Location Tracker</h2>
      
      <div className="location-status">
        {locationStatus === 'loading' && (
          <div className="loading-indicator">
            <div className="spinner"></div>
            <p>Acquiring location...</p>
          </div>
        )}
        
        {locationStatus === 'error' && (
          <div className="error-message">
            <p>
              <strong>Error:</strong> {locationError}
            </p>
            <button className="retry-button" onClick={handleRetry}>
              Retry
            </button>
          </div>
        )}
        
        {permissionStatus === 'denied' && (
          <div className="permission-instructions">
            <p>
              You've denied location access. To enable:
            </p>
            <ol>
              <li>Click the lock/info icon in your browser's address bar</li>
              <li>Find "Location" or "Site settings"</li>
              <li>Change the permission to "Allow"</li>
              <li>Refresh this page</li>
            </ol>
          </div>
        )}
      </div>
      
      {locationStatus === 'success' && currentLocation && (
        <div className="location-info">
          <div className="coordinates">
            <h3>Current Location</h3>
            <p className="coordinate-display">
              {formatCoordinates(currentLocation.lat, currentLocation.lng)}
            </p>
            <div className="location-details">
              <div className="detail-item">
                <span className="detail-label">Latitude:</span>
                <span className="detail-value">{currentLocation.lat.toFixed(6)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Longitude:</span>
                <span className="detail-value">{currentLocation.lng.toFixed(6)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Accuracy:</span>
                <span className="detail-value">
                  {accuracy ? `±${accuracy.toFixed(2)} meters` : 'Unknown'}
                </span>
              </div>
              {speed !== null && (
                <div className="detail-item">
                  <span className="detail-label">Speed:</span>
                  <span className="detail-value">
                    {speed ? `${(speed * 3.6).toFixed(2)} km/h` : 'Stationary'}
                  </span>
                </div>
              )}
              {timestamp && (
                <div className="detail-item">
                  <span className="detail-label">Updated:</span>
                  <span className="detail-value">
                    {timestamp.toLocaleTimeString()}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <div className="action-buttons">
            <button 
              className="action-button refresh-button" 
              onClick={getOneTimeLocation}
            >
              Refresh Location
            </button>
            {watchIdRef.current ? (
              <button 
                className="action-button stop-button" 
                onClick={stopLocationTracking}
              >
                Stop Tracking
              </button>
            ) : (
              <button 
                className="action-button start-button" 
                onClick={startLocationTracking}
              >
                Start Tracking
              </button>
            )}
          </div>
        </div>
      )}
      
      <div className="map-container">
        <LoadScript googleMapsApiKey="YOUR_GOOGLE_MAPS_API_KEY">
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={currentLocation || defaultCenter}
            zoom={15}
            options={mapOptions}
            onLoad={handleMapLoad}
          >
            {currentLocation && (
              <>
                <Marker
                  position={currentLocation}
                  icon={{
                    path: google.maps.SymbolPath.CIRCLE,
                    scale: 8,
                    fillColor: '#4285F4',
                    fillOpacity: 1,
                    strokeColor: '#FFFFFF',
                    strokeWeight: 2,
                  }}
                  onClick={() => setShowInfoWindow(true)}
                />
                
                {showInfoWindow && (
                  <InfoWindow
                    position={currentLocation}
                    onCloseClick={() => setShowInfoWindow(false)}
                  >
                    <div className="info-window">
                      <h4>Current Location</h4>
                      <p>{formatCoordinates(currentLocation.lat, currentLocation.lng)}</p>
                      <p>Accuracy: {accuracy ? `±${accuracy.toFixed(2)} m` : 'Unknown'}</p>
                      {timestamp && <p>Updated: {timestamp.toLocaleTimeString()}</p>}
                    </div>
                  </InfoWindow>
                )}
                
                {/* Show location history */}
                {locationHistory.slice(1).map((location, index) => (
                  <Marker
                    key={index}
                    position={location}
                    opacity={0.7 - (index * 0.1)}
                    icon={{
                      path: google.maps.SymbolPath.CIRCLE,
                      scale: 6,
                      fillColor: '#999999',
                      fillOpacity: 0.7,
                      strokeColor: '#FFFFFF',
                      strokeWeight: 1,
                    }}
                  />
                ))}
              </>
            )}
          </GoogleMap>
        </LoadScript>
      </div>
      
      {locationHistory.length > 1 && (
        <div className="location-history">
          <h3>Location History</h3>
          <div className="history-list">
            {locationHistory.map((location, index) => (
              <div key={index} className="history-item">
                <span className="history-time">
                  {location.timestamp.toLocaleTimeString()}
                </span>
                <span className="history-coords">
                  {formatCoordinates(location.lat, location.lng)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="location-disclaimer">
        <p>
          <strong>Note:</strong> Location accuracy may vary based on your device and environment.
          Your location data is only displayed in your browser and not stored on our servers.
        </p>
      </div>
    </div>
  );
};

export default LocationTracker;
