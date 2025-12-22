import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { AutomationConditionDto } from '@/types/AutomationsTypes';
import AutomationConditionItem from '@/components/automations/conditions/AutomationConditionItem'
import { shadowStyles } from "@/styles/shadowStyles";


interface AutomationConditionsProps {
    conditions: AutomationConditionDto[];
}

const AutomationConditions: React.FC<AutomationConditionsProps> = ({ conditions }) => {
    return (  
        <FlatList
            data={conditions}
            renderItem={({ item }) => <AutomationConditionItem item={item} />}
            keyExtractor={(item) => item.operationId} // TODO: Sync with backend - should return also condition Id
            scrollEnabled={false}
            style={[styles.flatListWrapper, shadowStyles.default]}
        />
    );
};

const styles = StyleSheet.create({
    flatListWrapper: {
        borderRadius: 12,
    }
});

export default AutomationConditions;