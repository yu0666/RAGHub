package com.knowhub.vo;

import lombok.Data;

@Data
public class ChatMessageVO {

    private String content;
    private String role;

    private Boolean done;

    private Long conversationId;
}
