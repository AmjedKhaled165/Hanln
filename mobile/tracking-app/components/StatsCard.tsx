import React from 'react';
import { View, Text, StyleSheet, ViewStyle, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../utils/theme';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: string;
    color?: string;
    subtitle?: string;
    trend?: 'up' | 'down' | 'neutral';
    style?: ViewStyle;
    customIcon?: any; // For custom image icons
}

export default function StatsCard({ title, value, icon, color, subtitle, trend, style, customIcon }: StatsCardProps) {
    const { colors, isDark } = useTheme();

    const cardColor = color || colors.tint;

    return (
        <View style={[styles.card, { backgroundColor: colors.card }, style]}>
            <View style={styles.header}>
                <View style={[styles.iconContainer, { backgroundColor: cardColor + '20' }]}>
                    {customIcon ? (
                        <Image source={customIcon} style={styles.customIconImage} />
                    ) : (
                        <Ionicons name={icon as any} size={24} color={cardColor} />
                    )}
                </View>
                {trend && (
                    <View style={[styles.trendContainer, { backgroundColor: trend === 'up' ? '#E8F5E9' : trend === 'down' ? '#FFEBEE' : '#F5F5F5' }]}>
                        <Ionicons
                            name={trend === 'up' ? 'arrow-up' : trend === 'down' ? 'arrow-down' : 'remove'}
                            size={16}
                            color={trend === 'up' ? '#4CAF50' : trend === 'down' ? '#F44336' : '#9E9E9E'}
                        />
                    </View>
                )}
            </View>

            <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
            <Text style={[styles.title, { color: colors.subText }]}>{title}</Text>

            {subtitle && (
                <Text style={[styles.subtitle, { color: colors.subText }]}>{subtitle}</Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        padding: 16,
        borderRadius: 20,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
        flex: 1,
        minWidth: 150,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    trendContainer: {
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderRadius: 12,
    },
    value: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    title: {
        fontSize: 14,
        fontWeight: '500',
    },
    subtitle: {
        fontSize: 12,
        marginTop: 4,
        opacity: 0.7,
    },
    customIconImage: {
        width: 32,
        height: 32,
        resizeMode: 'contain',
    },
});
