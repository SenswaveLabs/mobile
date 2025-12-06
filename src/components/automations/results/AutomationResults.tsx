import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { AutomationResultDto } from '@/types/AutomationsTypes';
import AutomationConditionItem from '../conditions/AutomationConditionItem';
import AutomationResultItem from './AutomationResultItem';

interface AutomationResultProps {
    results: AutomationResultDto[];
}

const AutomationResult: React.FC<AutomationResultProps> = ({ results }) => {
    return (
        <View style={styles.flatListWrapper}>
            <FlatList
                data={results}
                renderItem={({ item }) => <AutomationResultItem item={item} />}
                keyExtractor={(item) => item.operationId}
                scrollEnabled={false}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    flatListWrapper: {
        overflow: "hidden",
        borderRadius: 12,
    }
});

export default AutomationResult;