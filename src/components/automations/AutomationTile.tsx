import React from 'react';
import { Text, StyleSheet, Dimensions, View } from 'react-native';

import { GestureHandlerRootView, Pressable } from 'react-native-gesture-handler';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable'; // TODO: For Left Swip to delete element
import Reanimated, { SharedValue, useAnimatedStyle} from 'react-native-reanimated'; // TODO: For Left Swip to delete element
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "@/components/common/Icon";
import { AutomationDto } from '@/types/AutomationsTypes';

const screenWidth = Dimensions.get("window").width;
const borderRadius = 12;

interface AutomationTileProps{
    automation: AutomationDto
}

export default function AutomationTile() {
    const theme = useTheme();
    
    const onPress = () => {
        console.log("Pressable was pressed!");
    };
    const hardCodedIcon = "bulb"
    const nameOfAutomation = "Overheating"
    return (
    <View style={{...styles.wrapper, backgroundColor: "red"}}>
        <Pressable onPress={onPress} style={{...styles.presable}}>
            <View style={{...styles.iconContainer}}>
                <Icon icon={hardCodedIcon} size={40} color={"onPrimary"}/>
            </View>
            <View style={{...styles.textContainer}}>
                <Text style={styles.textStyle}>{nameOfAutomation}</Text>
            </View>
            <View style={{...styles.enabledContainer}}></View>
        </Pressable>       
    </View>
  );
}

const styles = StyleSheet.create({
    wrapper: {
        width: screenWidth - 20,
        height: 70,
        marginHorizontal: 10,
        marginTop: 10,
        flexDirection: "row",
        borderRadius: 12
    },
    presable: {
        flexDirection: "row",
        borderRadius: borderRadius,
        backgroundColor: "green"
    },
    iconContainer:{
        padding: 10,
        height: "100%",
        width: "20%",
        alignItems: "center",
        justifyContent: "center",
        // backgroundColor: "cyan"
    },
    textContainer: {
        width: "70%",
        justifyContent: "center",
        // backgroundColor: "yellow"
    },
    textStyle: {
        fontSize: 20,
        fontWeight: 300
    },
    enabledContainer: {
        width: "10%",
        borderTopRightRadius: borderRadius,
        borderBottomRightRadius: borderRadius,
        backgroundColor:"black"
    }
})