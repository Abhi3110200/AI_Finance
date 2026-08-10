// import { Ionicons } from '@expo/vector-icons';
// import { Tabs } from 'expo-router';
// import { Platform, StyleSheet, View } from 'react-native';

// import { useTheme } from '@/src/theme/ThemeProvider';

// export default function TabsLayout() {
//   const { colors } = useTheme();

//   return (
//     <Tabs
//       screenOptions={{
//         headerShown: false,
//         tabBarActiveTintColor: colors.brand,
//         tabBarInactiveTintColor: colors.textFaint,
//         tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
//         tabBarIconStyle: { width: 46, height: 28 },
//         tabBarItemStyle: { paddingVertical: 4 },
//         tabBarStyle: {
//           backgroundColor: colors.surface,
//           borderTopWidth: StyleSheet.hairlineWidth,
//           borderTopColor: colors.border,
//           height: Platform.OS === 'ios' ? 88 : 70,
//           paddingTop: 8,
//           paddingBottom: Platform.OS === 'ios' ? 28 : 12,
//           elevation: 0,
//         },
//         sceneStyle: { backgroundColor: colors.background },
//       }}>
//       <Tabs.Screen
//         name="index"
//         options={{
//           title: 'Home',
//           tabBarIcon: ({ color, focused }) => (
//             <TabIcon name={focused ? 'grid' : 'grid-outline'} color={color} focused={focused} />
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="finance"
//         options={{
//           title: 'Finance',
//           tabBarIcon: ({ color, focused }) => (
//             <TabIcon
//               name={focused ? 'swap-vertical' : 'swap-vertical-outline'}
//               color={color}
//               focused={focused}
//             />
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="khata"
//         options={{
//           title: 'Khata',
//           tabBarIcon: ({ color, focused }) => (
//             <TabIcon name={focused ? 'people' : 'people-outline'} color={color} focused={focused} />
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="insights"
//         options={{
//           title: 'Insights',
//           tabBarIcon: ({ color, focused }) => (
//             <TabIcon
//               name={focused ? 'pie-chart' : 'pie-chart-outline'}
//               color={color}
//               focused={focused}
//             />
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="profile"
//         options={{
//           title: 'Profile',
//           tabBarIcon: ({ color, focused }) => (
//             <TabIcon
//               name={focused ? 'person-circle' : 'person-circle-outline'}
//               color={color}
//               focused={focused}
//             />
//           ),
//         }}
//       />
//     </Tabs>
//   );
// }

// /**
//  * Fixed-size icon slot: the active pill is drawn behind the glyph rather than
//  * padded around it, so it never changes the icon's footprint in the tab bar.
//  */
// function TabIcon({
//   name,
//   color,
//   focused,
// }: {
//   name: keyof typeof Ionicons.glyphMap;
//   color: string;
//   focused: boolean;
// }) {
//   const { colors } = useTheme();
//   return (
//     <View
//       style={{
//         width: 46,
//         height: 28,
//         alignItems: 'center',
//         justifyContent: 'center',
//       }}>
//       {focused ? (
//         <View
//           style={{
//             ...StyleSheet.absoluteFillObject,
//             borderRadius: 999,
//             backgroundColor: colors.brandMuted,
//           }}
//         />
//       ) : null}
//       <Ionicons name={name} size={20} color={color} />
//     </View>
//   );
// }


import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import { useTheme } from '@/src/theme/ThemeProvider';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <NativeTabs
      disableTransparentOnScrollEdge={Platform.OS === 'ios'}
      backgroundColor={colors.surface}
      iconColor={{ default: colors.textFaint, selected: colors.brand }}
      labelStyle={{
        default: { color: colors.textFaint },
        selected: { color: colors.brand },
      }}
    >
      <NativeTabs.Trigger name="index">
        <Label>Home</Label>
        <Icon
          src={{
            default: <VectorIcon family={Ionicons} name="grid-outline" />,
            selected: <VectorIcon family={Ionicons} name="grid" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="finance">
        <Label>Finance</Label>
        <Icon
          src={{
            default: <VectorIcon family={Ionicons} name="swap-vertical-outline" />,
            selected: <VectorIcon family={Ionicons} name="swap-vertical" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="khata">
        <Label>Khata</Label>
        <Icon
          src={{
            default: <VectorIcon family={Ionicons} name="people-outline" />,
            selected: <VectorIcon family={Ionicons} name="people" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="insights">
        <Label>Insights</Label>
        <Icon
          src={{
            default: <VectorIcon family={Ionicons} name="pie-chart-outline" />,
            selected: <VectorIcon family={Ionicons} name="pie-chart" />,
          }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <Label>Profile</Label>
        <Icon
          src={{
            default: <VectorIcon family={Ionicons} name="person-circle-outline" />,
            selected: <VectorIcon family={Ionicons} name="person-circle" />,
          }}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}