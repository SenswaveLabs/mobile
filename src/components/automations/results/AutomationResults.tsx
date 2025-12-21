import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { AutomationResultDto } from '@/types/AutomationsTypes';
import AutomationResultItem from './AutomationResultItem';
import { shadowStyles } from "@/styles/shadowStyles";


interface AutomationResultProps {
    results: AutomationResultDto[];
}

const AutomationResult: React.FC<AutomationResultProps> = ({ results }) => {
    return (
        
        <FlatList
            data={results}
            renderItem={({ item }) => <AutomationResultItem item={item} />}
            keyExtractor={(item) => item.operationId}
            scrollEnabled={false}
            style={[styles.flatListWrapper, shadowStyles.default]}
            ListFooterComponent={
                <AutomationResultItem item={undefined} />
            }
        />
        
    );
};

const styles = StyleSheet.create({
    flatListWrapper: {
        borderRadius: 12,
    }
});

export default AutomationResult;