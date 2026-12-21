package com.mentordesk.realtime;

import com.mentordesk.session.SessionService;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.socket.config.annotation.*;

@Configuration @EnableWebSocketMessageBroker
public class SocketConfig implements WebSocketMessageBrokerConfigurer{
    private final JwtDecoder decoder;
    private final SessionService sessions;
    private final String origins;
    private static final Pattern TOPIC=Pattern.compile("^/topic/session/([a-f0-9-]{36})$");
    private static final Pattern SEND=Pattern.compile("^/app/room/([a-f0-9-]{36})/(sync|code|chat|language|awareness|signal)$");
    public SocketConfig(JwtDecoder decoder,SessionService sessions,@Value("${app.frontend-origin}") String origins){
        this.decoder=decoder;this.sessions=sessions;this.origins=origins;
    }
    @Override public void registerStompEndpoints(StompEndpointRegistry registry){
        registry.addEndpoint("/ws").setAllowedOrigins(origins.split(","));
        registry.addEndpoint("/ws-sockjs").setAllowedOrigins(origins.split(",")).withSockJS();
    }
    @Override public void configureMessageBroker(MessageBrokerRegistry registry){
        registry.enableSimpleBroker("/topic","/queue");registry.setApplicationDestinationPrefixes("/app");registry.setUserDestinationPrefix("/user");
        registry.setPreservePublishOrder(true);
    }
    @Override public void configureWebSocketTransport(WebSocketTransportRegistration registry){
        registry.setMessageSizeLimit(1100000).setSendBufferSizeLimit(2200000).setSendTimeLimit(20000);
    }
    @Override public void configureClientInboundChannel(ChannelRegistration registration){
        registration.interceptors(new ChannelInterceptor(){
            @Override public Message<?> preSend(Message<?> message,MessageChannel channel){
                var accessor=MessageHeaderAccessor.getAccessor(message,StompHeaderAccessor.class);
                if(accessor==null||accessor.getCommand()==null)return message;
                var cmd=accessor.getCommand();
                if(cmd==StompCommand.CONNECT||cmd==StompCommand.STOMP){
                    String header=accessor.getFirstNativeHeader("Authorization");
                    if(header==null||!header.startsWith("Bearer "))throw new IllegalArgumentException("Authentication required");
                    Jwt jwt=decoder.decode(header.substring(7));
                    accessor.setUser(new org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken(jwt));
                }else if(cmd==StompCommand.SUBSCRIBE||cmd==StompCommand.SEND){
                    var user=accessor.getUser();
                    if(!(user instanceof org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken auth)||auth.getToken().getExpiresAt().isBefore(java.time.Instant.now()))throw new IllegalArgumentException("Authentication expired");
                    String dest=accessor.getDestination();
                    if(cmd==StompCommand.SUBSCRIBE&&"/user/queue/errors".equals(dest))return message;
                    var match=(cmd==StompCommand.SUBSCRIBE?TOPIC:SEND).matcher(dest==null?"":dest);
                    if(!match.matches())throw new IllegalArgumentException("Invalid room destination");
                    if(cmd==StompCommand.SUBSCRIBE||"sync".equals(match.group(2)))sessions.member(match.group(1),user.getName());
                    else sessions.assertWritable(match.group(1),user.getName());
                }
                return message;
            }
        });
    }
}
