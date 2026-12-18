; Registers the browser with Windows so it can be picked as the default browser.
; Everything goes to HKCU (per user install), nothing needs admin rights.
!macro customInstall
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}" "" "${PRODUCT_NAME}"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities" "ApplicationName" "${PRODUCT_NAME}"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities" "ApplicationDescription" "${PRODUCT_NAME} Browser"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities" "ApplicationIcon" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities\URLAssociations" "http" "${PRODUCT_NAME}URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities\URLAssociations" "https" "${PRODUCT_NAME}URL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities\FileAssociations" ".htm" "${PRODUCT_NAME}HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities\FileAssociations" ".html" "${PRODUCT_NAME}HTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities\StartMenu" "StartMenuInternet" "${PRODUCT_NAME}"
  WriteRegStr HKCU "Software\RegisteredApplications" "${PRODUCT_NAME}" "Software\Clients\StartMenuInternet\${PRODUCT_NAME}\Capabilities"
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}URL" "" "${PRODUCT_NAME} URL"
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}URL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}URL\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}URL\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}HTML" "" "${PRODUCT_NAME} HTML Document"
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}HTML\DefaultIcon" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME},0"
  WriteRegStr HKCU "Software\Classes\${PRODUCT_NAME}HTML\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!macro customUnInstall
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\${PRODUCT_NAME}"
  DeleteRegValue HKCU "Software\RegisteredApplications" "${PRODUCT_NAME}"
  DeleteRegKey HKCU "Software\Classes\${PRODUCT_NAME}URL"
  DeleteRegKey HKCU "Software\Classes\${PRODUCT_NAME}HTML"
!macroend
