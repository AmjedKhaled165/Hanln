import React from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useTheme } from '../utils/theme';

interface AnalyticsChartProps {
    title?: string;
    data: {
        labels: string[];
        datasets: {
            data: number[];
        }[];
    };
    type?: 'line' | 'bar';
    height?: number;
    yAxisLabel?: string;
    yAxisSuffix?: string;
}

export default function AnalyticsChart({
    title,
    data,
    type = 'line',
    height = 220,
    yAxisLabel = '',
    yAxisSuffix = ''
}: AnalyticsChartProps) {
    const { colors, isDark } = useTheme();
    const screenWidth = Dimensions.get('window').width;

    const chartConfig = {
        backgroundGradientFrom: isDark ? '#1e1e1e' : '#ffffff',
        backgroundGradientTo: isDark ? '#1e1e1e' : '#ffffff',
        color: (opacity = 1) => `rgba(80, 77, 255, ${opacity})`,
        labelColor: (opacity = 1) => isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
        strokeWidth: 2, // optional, default 3
        barPercentage: 0.5,
        useShadowColorFromDataset: false // optional
    };

    const style = {
        marginVertical: 8,
        borderRadius: 16,
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.card }]}>
            {title && (
                <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            )}

            {/* 
               Note: React Native Chart Kit can be tricky on Web. 
               Ideally we would use a web-specific library or SVG for web, 
               but for now we'll wrap it or use it as is if compatible.
            */}
            {type === 'line' ? (
                <LineChart
                    data={data}
                    width={screenWidth - 64} // Subtract padding
                    height={height}
                    yAxisLabel={yAxisLabel}
                    yAxisSuffix={yAxisSuffix}
                    chartConfig={chartConfig}
                    bezier
                    style={style}
                    withInnerLines={false}
                    withOuterLines={false}
                />
            ) : (
                <BarChart
                    data={data}
                    width={screenWidth - 64}
                    height={height}
                    yAxisLabel={yAxisLabel}
                    yAxisSuffix={yAxisSuffix}
                    chartConfig={chartConfig}
                    style={style}
                    showValuesOnTopOfBars
                    fromZero
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        borderRadius: 24,
        alignItems: 'center',
        marginBottom: 20,
        width: '100%',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
        alignSelf: 'flex-start',
    },
});
