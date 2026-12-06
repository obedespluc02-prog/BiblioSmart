import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PALETTE } from '../theme/palette';

type Props = {
    label: string;
    value: number;
};

export const MetricCard = ({ label, value }: Props) => {
    return (
        <View style={styles.card}>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.label}>{label}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        flex: 1,
        backgroundColor: PALETTE.superficie,
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: PALETTE.borde,
    },
    value: {
        fontSize: 22,
        fontWeight: 'bold',
        color: PALETTE.acento,
    },
    label: {
        fontSize: 12,
        color: PALETTE.secundario,
        marginTop: 4,
        textAlign: 'center',
    },
});
