import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { AutomationConditionDto } from '@/types/AutomationsTypes';
import AutomationConditionItem from '@/components/automations/conditions/AutomationConditionItem'

interface AutomationConditionsProps {
    conditions: AutomationConditionDto[];
}

const AutomationConditions: React.FC<AutomationConditionsProps> = ({ conditions }) => {
    return (
        <View style={styles.flatListWrapper}>
            <FlatList
                data={conditions}
                renderItem={({ item }) => <AutomationConditionItem item={item} />}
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

export default AutomationConditions;