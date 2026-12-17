import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { HOME_PATH } from './navigation'
import { AccountScreen, PersonalDetailsScreen, SavedTravellersScreen } from './screens/AccountScreen'
import { AirlineScreen } from './screens/AirlineScreen'
import { AboutScreen, HelpScreen, PrivacyScreen, TermsScreen } from './screens/InfoScreens'
import { MoreScreen } from './screens/MoreScreen'
import { CheckInScreen } from './screens/CheckInScreen'
import { AssistantScreen } from './screens/AssistantScreen'
import { BagsScreen } from './screens/BagsScreen'
import { FareScreen } from './screens/FareScreen'
import { FlightDetailsScreen } from './screens/FlightDetailsScreen'
import { FlightListScreen } from './screens/FlightListScreen'
import { HomeScreen } from './screens/HomeScreen'
import { DetailsScreen } from './screens/DetailsScreen'
import { ConfirmationScreen } from './screens/ConfirmationScreen'
import { PaymentScreen } from './screens/PaymentScreen'
import { ReviewScreen } from './screens/ReviewScreen'
import { SeatsScreen } from './screens/SeatsScreen'
import { TripScreen } from './screens/TripScreen'
import { TripsScreen } from './screens/TripsScreen'
import { SearchProvider } from './search/SearchContext'

// HashRouter: endereços com # funcionam no GitHub Pages sem servidor
export default function App() {
  return (
    <SearchProvider>
      <HashRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to={HOME_PATH} replace />} />
            <Route path="home" element={<HomeScreen />} />
            <Route path="results" element={<FlightListScreen key="outbound" leg="outbound" />} />
            <Route path="results/return" element={<FlightListScreen key="return" leg="return" />} />
            <Route path="flight/:leg/:id" element={<FlightDetailsScreen />} />
            <Route path="fare" element={<FareScreen />} />
            <Route path="bags" element={<BagsScreen />} />
            <Route path="seats" element={<Navigate to="/seats/0" replace />} />
            <Route path="seats/:step" element={<SeatsScreen />} />
            <Route path="details" element={<DetailsScreen />} />
            <Route path="review" element={<ReviewScreen />} />
            <Route path="payment" element={<PaymentScreen />} />
            <Route path="confirmation/:ref" element={<ConfirmationScreen />} />
            <Route path="assistant" element={<AssistantScreen />} />
            <Route path="trips" element={<TripsScreen />} />
            <Route path="trips/:ref" element={<TripScreen />} />
            <Route path="check-in" element={<CheckInScreen />} />
            <Route path="airline/:id" element={<AirlineScreen />} />
            <Route path="more" element={<MoreScreen />} />
            <Route path="more/help" element={<HelpScreen />} />
            <Route path="more/about" element={<AboutScreen />} />
            <Route path="more/privacy" element={<PrivacyScreen />} />
            <Route path="more/terms" element={<TermsScreen />} />
            <Route path="account" element={<AccountScreen />} />
            <Route path="account/details" element={<PersonalDetailsScreen />} />
            <Route path="account/travellers" element={<SavedTravellersScreen />} />
            <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </SearchProvider>
  )
}
